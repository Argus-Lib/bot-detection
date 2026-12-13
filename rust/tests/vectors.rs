use argus_bot_detection::{assess, Behavior, Fingerprint};
use serde_json::Value;

#[test]
fn vectors() {
    let raw = std::fs::read_to_string("../spec/vectors/detection-v1.json").unwrap();
    let v: Value = serde_json::from_str(&raw).unwrap();
    for c in v["cases"].as_array().unwrap() {
        let fp: Fingerprint = serde_json::from_value(c["input"]["fingerprint"].clone()).unwrap_or_default();
        let b: Behavior = serde_json::from_value(c["input"]["behavior"].clone()).unwrap_or_default();
        let r = assess(&fp, &b);
        assert_eq!(r.verdict, c["expectVerdict"].as_str().unwrap(), "verdict {}", c["name"]);
        assert_eq!(r.score, c["minScore"].as_i64().unwrap(), "score {}", c["name"]);
        for code in c["codes"].as_array().unwrap() {
            let cd = code.as_str().unwrap();
            assert!(r.codes.contains(&cd), "{} missing {}", c["name"], cd);
        }
    }
}
