import type { DetectionInput, DetectorOptions, Reason, RiskAssessment } from "./types.js";

/**
 * Heuristic bot detector. Produces a 0–100 risk score (higher = more bot-like).
 * Each signal contributes a weighted reason; the weights are the public contract
 * (mirrored in spec/signals.md and the conformance vectors).
 */
export class Detector {
  private suspicious: number;
  private bot: number;
  private overrides: Record<string, number>;

  constructor(options: DetectorOptions = {}) {
    this.suspicious = options.thresholds?.suspicious ?? 30;
    this.bot = options.thresholds?.bot ?? 70;
    this.overrides = options.weights ?? {};
  }

  private w(code: string, base: number): number {
    return this.overrides[code] ?? base;
  }

  assess(input: DetectionInput): RiskAssessment {
    const reasons: Reason[] = [];
    const fp = input.fingerprint ?? {};
    const b = input.behavior ?? {};
    let score = 0;

    const add = (code: string, base: number, detail?: string) => {
      const weight = this.w(code, base);
      if (weight === 0) return;
      score += weight;
      reasons.push({ code, weight, detail });
    };

    // ---- fingerprint signals ----
    if (fp.webdriver === true) add("WEBDRIVER", 50, "navigator.webdriver=true");
    if (fp.plugins === 0) add("NO_PLUGINS", 10, "0 plugins (headless tell)");
    const ua = fp.ua ?? "";
    if (!ua) add("NO_UA", 15, "missing user-agent");
    if (/HeadlessChrome|PhantomJS|puppeteer|playwright|selenium/i.test(ua)) {
      add("HEADLESS_UA", 45, "automation UA");
    }
    // device coherence: mobile UA must claim touch
    const mobileUa = /Mobile|Android|iPhone|iPad/i.test(ua);
    if (mobileUa && fp.touchSupport === false) add("UA_TOUCH_MISMATCH", 20, "mobile UA, no touch");
    if (!mobileUa && fp.touchSupport === true) add("DESKTOP_TOUCH_ODD", 5, "desktop UA claims touch");
    if (fp.languages !== undefined && fp.languages.length === 0) add("NO_LANGUAGES", 10, "no navigator.languages");
    if (fp.hardwareConcurrency === 0) add("NO_CORES", 10, "hardwareConcurrency=0");

    // ---- behavior signals ----
    if (b.firstInteractionMs !== undefined) {
      if (b.firstInteractionMs < 50) add("INSTANT_INTERACTION", 25, "sub-50ms first input");
      else if (b.firstInteractionMs > 180_000) add("NO_INTERACTION", 15, "no interaction for 3min");
    }
    if (b.pointerMoves !== undefined) {
      if (b.pointerMoves < 3) add("FEW_POINTER_MOVES", 20, "<3 pointer moves");
    }
    if (b.dtVariance !== undefined && b.dtVariance === 0) add("UNIFORM_TIMING", 25, "all-equal event deltas");
    if (b.reversals !== undefined && b.reversals > 8) add("TOO_MANY_REVERSALS", 15, ">8 direction reversals");
    if (b.durationMs !== undefined && b.durationMs < 100) add("TOO_FAST", 20, "sub-100ms session");
    if (b.keyEvents !== undefined && b.keyEvents === 0 && b.pointerMoves !== undefined && b.pointerMoves > 10) {
      add("NO_KEYS", 5, "much pointing, no typing");
    }

    score = Math.max(0, Math.min(100, score));
    const verdict = score >= this.bot ? "bot" : score >= this.suspicious ? "suspicious" : "human";
    return { score, verdict, reasons };
  }
}

export function createDetector(options?: DetectorOptions): Detector {
  return new Detector(options);
}
