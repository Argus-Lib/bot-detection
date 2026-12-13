//! Argus bot detection — heuristic scoring. Mirrors node + spec/vectors.
use serde::Deserialize;
use std::sync::OnceLock;

#[derive(Default, Deserialize)]
#[serde(default)]
pub struct Fingerprint {
    pub ua: Option<String>,
    #[serde(rename = "touchSupport")]
    pub touch_support: Option<bool>,
    pub plugins: Option<i64>,
    pub languages: Option<Vec<String>>,
    #[serde(rename = "hardwareConcurrency")]
    pub hardware_concurrency: Option<i64>,
    pub webdriver: Option<bool>,
}

#[derive(Default, Deserialize)]
#[serde(default)]
pub struct Behavior {
    #[serde(rename = "firstInteractionMs")]
    pub first_interaction_ms: Option<f64>,
    #[serde(rename = "pointerMoves")]
    pub pointer_moves: Option<f64>,
    #[serde(rename = "dtVariance")]
    pub dt_variance: Option<f64>,
    pub reversals: Option<f64>,
    #[serde(rename = "durationMs")]
    pub duration_ms: Option<f64>,
    #[serde(rename = "keyEvents")]
    pub key_events: Option<f64>,
}

pub struct Assessment {
    pub score: i64,
    pub verdict: String,
    pub codes: Vec<&'static str>,
}

fn is_headless(ua: &str) -> bool {
    let l = ua.to_lowercase();
    ["headlesschrome", "phantomjs", "puppeteer", "playwright", "selenium"].iter().any(|k| l.contains(k))
}
fn is_mobile(ua: &str) -> bool {
    let l = ua.to_lowercase();
    ["mobile", "android", "iphone", "ipad"].iter().any(|k| l.contains(k))
}

pub fn assess(fp: &Fingerprint, b: &Behavior) -> Assessment {
    let mut score: i64 = 0;
    let mut codes: Vec<&'static str> = Vec::new();
    let mut add = |c: &'static str, w: i64, score: &mut i64, codes: &mut Vec<&'static str>| {
        *score += w;
        codes.push(c);
    };

    if fp.webdriver == Some(true) { add("WEBDRIVER", 50, &mut score, &mut codes); }
    if fp.plugins == Some(0) { add("NO_PLUGINS", 10, &mut score, &mut codes); }
    let ua = fp.ua.clone().unwrap_or_default();
    if ua.is_empty() { add("NO_UA", 15, &mut score, &mut codes); }
    if !ua.is_empty() && is_headless(&ua) { add("HEADLESS_UA", 45, &mut score, &mut codes); }
    let mobile = !ua.is_empty() && is_mobile(&ua);
    if mobile && fp.touch_support == Some(false) { add("UA_TOUCH_MISMATCH", 20, &mut score, &mut codes); }
    if !mobile && fp.touch_support == Some(true) { add("DESKTOP_TOUCH_ODD", 5, &mut score, &mut codes); }
    if let Some(l) = &fp.languages { if l.is_empty() { add("NO_LANGUAGES", 10, &mut score, &mut codes); } }
    if fp.hardware_concurrency == Some(0) { add("NO_CORES", 10, &mut score, &mut codes); }

    if let Some(f) = b.first_interaction_ms {
        if f < 50.0 { add("INSTANT_INTERACTION", 25, &mut score, &mut codes); }
        else if f > 180_000.0 { add("NO_INTERACTION", 15, &mut score, &mut codes); }
    }
    if let Some(p) = b.pointer_moves { if p < 3.0 { add("FEW_POINTER_MOVES", 20, &mut score, &mut codes); } }
    if b.dt_variance == Some(0.0) { add("UNIFORM_TIMING", 25, &mut score, &mut codes); }
    if let Some(r) = b.reversals { if r > 8.0 { add("TOO_MANY_REVERSALS", 15, &mut score, &mut codes); } }
    if let Some(d) = b.duration_ms { if d < 100.0 { add("TOO_FAST", 20, &mut score, &mut codes); } }
    if b.key_events == Some(0.0) && b.pointer_moves.map(|p| p > 10.0).unwrap_or(false) {
        add("NO_KEYS", 5, &mut score, &mut codes);
    }

    score = score.clamp(0, 100);
    let verdict = if score >= 70 { "bot" } else if score >= 30 { "suspicious" } else { "human" };
    Assessment { score, verdict: verdict.to_string(), codes }
}

#[allow(dead_code)]
fn _cache() -> &'static OnceLock<()> { static C: OnceLock<()> = OnceLock::new(); &C }
