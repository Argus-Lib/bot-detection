# bot-detection — device fingerprinting + behavioral risk scoring

> Part of the [Argus](https://github.com/Argus-Lib) security family.

Combines device/browser coherence and interaction-timing signals into a 0–100
**risk score** (higher = more bot-like). Every language lives in its own
directory and reproduces the same scores from the shared [`spec/vectors`](spec/vectors).

Security by design: a **cost-raiser and signal for your own policy**, not proof of
humanity — see [limits](#what-it-does-not-do).

## Layout

```
bot-detection/
├── spec/vectors/        # sample clients with expected score/verdict/codes
├── node/                # TS reference (Detector + RiskTracker over pluggable store)
├── python/  go/  rust/  php/  ruby/   # zero/one-dep ports, all pass vectors
├── java/  cpp/  zig/    # skeletons
```

## Node quick start

```ts
import { createDetector } from "@argus/bot-detection";

const r = createDetector().assess({ fingerprint, behavior });
// r.score 0..100, r.verdict "human"|"suspicious"|"bot", r.reasons[]
if (r.verdict === "bot") deny();
```

With history (pluggable storage):

```ts
import { RiskTracker } from "@argus/bot-detection";
const tracker = await RiskTracker.create({}, { redisUrl: process.env.REDIS_URL });
const r = await tracker.assess({ clientId, fingerprint, behavior });
```

Storage is always configurable (`@argus/store`): memory default, Redis/custom by config.

## Signals & weights (defaults)

**Fingerprint:** `webdriver` (50), headless UA (45), mobile-UA-without-touch (20),
no UA (15), no plugins (10), no languages (10), 0 cores (10).
**Behavior:** uniform timing (25), instant interaction <50ms (25), few pointer moves (20),
sub-100ms session (20), >8 reversals (15), no interaction (15).

`score >= 70` → bot, `>= 30` → suspicious, else human. Override weights/thresholds.

## Conformance (all languages)

```bash
make conformance     # every installed port replays spec/vectors/detection-v1.json
make gen-vectors     # regenerate vectors from the Node reference
```

Verified ports: **Node · Python · Go · Rust · PHP · Ruby**. Each must match
`expectVerdict`, `minScore`, and every expected reason code.

## What it does NOT do

- **Client signals are forgeable.** A determined bot can spoof `navigator`, timing, and trails. This raises the cost of convincing automation; it is not attestation.
- **No device attestation** (Play Integrity / App Attest) — planned.
- **Heuristic weights need tuning** per app; start in observe-only mode.
- Pairs well with [`captcha`](https://github.com/Argus-Lib/captcha/) (which already ships a behavioral scorer) and [`rate-limit`](https://github.com/Argus-Lib/rate-limit/).

## License

Apache-2.0.
