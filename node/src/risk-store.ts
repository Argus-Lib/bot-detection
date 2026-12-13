import { createStore, type KeyValueStore, type StoreFactoryOptions } from "@argus-lib/store";
import { createDetector, type Detector } from "./detector.js";
import type { DetectionInput, DetectorOptions, RiskAssessment } from "./types.js";

/**
 * Wraps a Detector with **pluggable storage** for per-client risk history. The
 * detector itself is stateless; history (recent scores) lives in a KeyValueStore
 * so you can swap memory → Redis → DB without changing detection logic.
 */
export class RiskTracker {
  constructor(
    private detector: Detector,
    private store: KeyValueStore,
    private historyTtlSec = 3600,
  ) {}

  static async create(
    detectorOptions: DetectorOptions,
    storeOptions: StoreFactoryOptions = {},
    historyTtlSec = 3600,
  ): Promise<RiskTracker> {
    const { store } = await createStore(storeOptions);
    return new RiskTracker(createDetector(detectorOptions), store, historyTtlSec);
  }

  async assess(input: DetectionInput): Promise<RiskAssessment & { clientHistory?: number }> {
    const base = this.detector.assess(input);
    if (!input.clientId) return base;

    const key = `bot:risk:${input.clientId}`;
    // Running high-water mark of recent risk; used as a light history signal.
    const prev = Number((await this.store.get(key)) ?? 0);
    const combined = Math.max(base.score, Math.round(prev * 0.8));
    await this.store.set(key, String(combined), this.historyTtlSec);
    return { ...base, score: combined, clientHistory: prev };
  }
}

