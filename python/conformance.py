import json
import sys
from argus_bot import assess

v = json.load(open(sys.argv[1]))
fails = 0
for case in v["cases"]:
    inp = case["input"]
    r = assess(inp.get("fingerprint", {}), inp.get("behavior", {}))
    if r.verdict != case["expectVerdict"]:
        print(f"  FAIL verdict {case['name']}: got {r.verdict} want {case['expectVerdict']}"); fails += 1
    if r.score != case["minScore"]:
        print(f"  FAIL score {case['name']}: got {r.score} want {case['minScore']}"); fails += 1
    for code in case["codes"]:
        if code not in r.codes:
            print(f"  FAIL code {case['name']}: missing {code} (got {r.codes})"); fails += 1
print("BOT-DETECTION (python): all cases passed" if fails == 0 else f"BOT-DETECTION (python): {fails} failures")
sys.exit(0 if fails == 0 else 1)
