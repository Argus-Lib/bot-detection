"""Argus bot-detection — Python port (zero deps). Mirrors node scoring + spec/vectors."""
from __future__ import annotations
import re
from dataclasses import dataclass, field

HEADLESS = re.compile(r"HeadlessChrome|PhantomJS|puppeteer|playwright|selenium", re.I)
MOBILE = re.compile(r"Mobile|Android|iPhone|iPad", re.I)


@dataclass
class Assessment:
    score: int
    verdict: str
    codes: list


def assess(fp: dict, behavior: dict, suspicious=30, bot=70, weights=None) -> Assessment:
    w = weights or {}
    def wt(code, base):
        return w.get(code, base)

    reasons = []
    score = 0

    def add(code, base):
        nonlocal score
        weight = wt(code, base)
        if weight == 0:
            return
        score += weight
        reasons.append(code)

    # fingerprint
    if fp.get("webdriver") is True:
        add("WEBDRIVER", 50)
    if fp.get("plugins") == 0:
        add("NO_PLUGINS", 10)
    ua = fp.get("ua", "")
    if not ua:
        add("NO_UA", 15)
    if ua and HEADLESS.search(ua):
        add("HEADLESS_UA", 45)
    mobile = bool(MOBILE.search(ua)) if ua else False
    if mobile and fp.get("touchSupport") is False:
        add("UA_TOUCH_MISMATCH", 20)
    if not mobile and fp.get("touchSupport") is True:
        add("DESKTOP_TOUCH_ODD", 5)
    if "languages" in fp and len(fp.get("languages") or []) == 0:
        add("NO_LANGUAGES", 10)
    if fp.get("hardwareConcurrency") == 0:
        add("NO_CORES", 10)

    # behavior
    fim = behavior.get("firstInteractionMs")
    if fim is not None:
        if fim < 50:
            add("INSTANT_INTERACTION", 25)
        elif fim > 180000:
            add("NO_INTERACTION", 15)
    pm = behavior.get("pointerMoves")
    if pm is not None and pm < 3:
        add("FEW_POINTER_MOVES", 20)
    if behavior.get("dtVariance") == 0 and "dtVariance" in behavior:
        add("UNIFORM_TIMING", 25)
    rev = behavior.get("reversals")
    if rev is not None and rev > 8:
        add("TOO_MANY_REVERSALS", 15)
    dur = behavior.get("durationMs")
    if dur is not None and dur < 100:
        add("TOO_FAST", 20)
    ke = behavior.get("keyEvents")
    if ke == 0 and pm is not None and pm > 10:
        add("NO_KEYS", 5)

    score = max(0, min(100, score))
    verdict = "bot" if score >= bot else "suspicious" if score >= suspicious else "human"
    return Assessment(score, verdict, reasons)
