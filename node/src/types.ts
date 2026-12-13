/**
 * Bot-detection inputs & outputs (language-neutral; mirrors spec/signals.md).
 *
 * A detection run combines two signal classes:
 *  - `fingerprint`: device/browser coherence (UA vs platform, headless tells)
 *  - `behavior`: interaction timing/trail features
 * Output is a `RiskAssessment` with a 0–100 score (higher = more bot-like) and
 * the reasons that drove it.
 */

export interface FingerprintSignals {
  ua?: string;
  platform?: string;
  languages?: string[];
  hardwareConcurrency?: number;
  devicePixelRatio?: number;
  touchSupport?: boolean;
  webdriver?: boolean;
  /** navigator.plugins length (headless often 0). */
  plugins?: number;
  /** setTimeout drift probe result in ms (headless often ~0). */
  timezone?: string;
  /** Client-reported timezone offset minutes. */
  tzOffsetMin?: number;
}

export interface BehaviorSignals {
  /** ms between load and first input. */
  firstInteractionMs?: number;
  /** Total interaction duration. */
  durationMs?: number;
  /** Number of pointer moves. */
  pointerMoves?: number;
  /** Variance of inter-event deltas. */
  dtVariance?: number;
  /** Number of direction reversals in motion. */
  reversals?: number;
  /** Visibility changes. */
  visibilityChanges?: number;
  /** Key events during form typing. */
  keyEvents?: number;
  /** Whether any element received focus. */
  focusEvents?: number;
}

export interface DetectionInput {
  fingerprint?: FingerprintSignals;
  behavior?: BehaviorSignals;
  /** Optional client id for history-based scoring. */
  clientId?: string;
}

export interface Reason {
  code: string;
  weight: number;
  detail?: string;
}

export interface RiskAssessment {
  /** 0–100; higher = more bot-like. */
  score: number;
  /** "human" | "suspicious" | "bot" */
  verdict: "human" | "suspicious" | "bot";
  reasons: Reason[];
}

export interface DetectorOptions {
  /** Score thresholds (default human<30, bot>=70). */
  thresholds?: { suspicious?: number; bot?: number };
  /** Extra weight overrides for specific reason codes. */
  weights?: Record<string, number>;
}
