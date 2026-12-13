import { describe, expect, it } from "vitest";
import { createDetector } from "../src/detector.js";
import { RiskTracker } from "../src/risk-store.js";
import { MemoryStore } from "@argus-lib/store";

const det = createDetector();

describe("detector", () => {
  it("passes a human-like client", () => {
    const r = det.assess({
      fingerprint: { ua: "Mozilla/5.0 Desktop", touchSupport: false, plugins: 3, languages: ["en"], hardwareConcurrency: 8, webdriver: false },
      behavior: { firstInteractionMs: 900, pointerMoves: 20, dtVariance: 40, reversals: 2, durationMs: 3000, keyEvents: 5 },
    });
    expect(r.verdict).toBe("human");
    expect(r.score).toBeLessThan(30);
  });

  it("flags webdriver + headless UA as bot", () => {
    const r = det.assess({ fingerprint: { ua: "Mozilla/5.0 HeadlessChrome/120", webdriver: true, plugins: 0 } });
    expect(r.verdict).toBe("bot");
    expect(r.reasons.some((x) => x.code === "WEBDRIVER")).toBe(true);
    expect(r.reasons.some((x) => x.code === "HEADLESS_UA")).toBe(true);
  });

  it("flags uniform timing", () => {
    const r = det.assess({ behavior: { dtVariance: 0, pointerMoves: 20, firstInteractionMs: 800 } });
    expect(r.reasons.some((x) => x.code === "UNIFORM_TIMING")).toBe(true);
  });

  it("clamps score to 0..100", () => {
    const r = det.assess({ fingerprint: { ua: "HeadlessChrome puppeteer", webdriver: true, plugins: 0, languages: [], hardwareConcurrency: 0 } });
    expect(r.score).toBeLessThanOrEqual(100);
  });
});

describe("RiskTracker (pluggable storage)", () => {
  it("records and combines history over an injected store", async () => {
    const store = new MemoryStore();
    const tracker = new RiskTracker(createDetector(), store);
    const r1 = await tracker.assess({ clientId: "c1", fingerprint: { webdriver: true } });
    expect(r1.score).toBeGreaterThan(0);
    const r2 = await tracker.assess({ clientId: "c1", fingerprint: {} });
    expect(r2.clientHistory).toBeGreaterThan(0); // saw prior risk
  });

  it("RiskTracker.create defaults to memory", async () => {
    const tracker = await RiskTracker.create({});
    const r = await tracker.assess({ fingerprint: { ua: "Mozilla/5.0" } });
    expect(r.verdict).toBe("human");
  });
});
