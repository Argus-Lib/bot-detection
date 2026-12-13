// Package argusbot — heuristic bot detection. Mirrors node scoring + vectors.
package argusbot

import "regexp"

type Fingerprint struct {
	UA                  string   `json:"ua"`
	TouchSupport        *bool    `json:"touchSupport"`
	Plugins             *int     `json:"plugins"`
	Languages           []string `json:"languages"`
	HasLanguages        bool     `json:"-"`
	HardwareConcurrency *int     `json:"hardwareConcurrency"`
	Webdriver           *bool    `json:"webdriver"`
}

type Behavior struct {
	FirstInteractionMs *float64 `json:"firstInteractionMs"`
	PointerMoves       *float64 `json:"pointerMoves"`
	DtVariance         *float64 `json:"dtVariance"`
	Reversals          *float64 `json:"reversals"`
	DurationMs         *float64 `json:"durationMs"`
	KeyEvents          *float64 `json:"keyEvents"`
}

type Assessment struct {
	Score   int
	Verdict string
	Codes   []string
}

var headless = regexp.MustCompile(`(?i)HeadlessChrome|PhantomJS|puppeteer|playwright|selenium`)
var mobile = regexp.MustCompile(`(?i)Mobile|Android|iPhone|iPad`)

func Assess(fp Fingerprint, b Behavior) Assessment {
	score := 0
	var codes []string
	add := func(code string, w int) { score += w; codes = append(codes, code) }

	if fp.Webdriver != nil && *fp.Webdriver {
		add("WEBDRIVER", 50)
	}
	if fp.Plugins != nil && *fp.Plugins == 0 {
		add("NO_PLUGINS", 10)
	}
	if fp.UA == "" {
		add("NO_UA", 15)
	}
	if fp.UA != "" && headless.MatchString(fp.UA) {
		add("HEADLESS_UA", 45)
	}
	isMobile := fp.UA != "" && mobile.MatchString(fp.UA)
	if isMobile && fp.TouchSupport != nil && !*fp.TouchSupport {
		add("UA_TOUCH_MISMATCH", 20)
	}
	if !isMobile && fp.TouchSupport != nil && *fp.TouchSupport {
		add("DESKTOP_TOUCH_ODD", 5)
	}
	if fp.Languages != nil && len(fp.Languages) == 0 {
		add("NO_LANGUAGES", 10)
	}
	if fp.HardwareConcurrency != nil && *fp.HardwareConcurrency == 0 {
		add("NO_CORES", 10)
	}

	if b.FirstInteractionMs != nil {
		if *b.FirstInteractionMs < 50 {
			add("INSTANT_INTERACTION", 25)
		} else if *b.FirstInteractionMs > 180000 {
			add("NO_INTERACTION", 15)
		}
	}
	if b.PointerMoves != nil && *b.PointerMoves < 3 {
		add("FEW_POINTER_MOVES", 20)
	}
	if b.DtVariance != nil && *b.DtVariance == 0 {
		add("UNIFORM_TIMING", 25)
	}
	if b.Reversals != nil && *b.Reversals > 8 {
		add("TOO_MANY_REVERSALS", 15)
	}
	if b.DurationMs != nil && *b.DurationMs < 100 {
		add("TOO_FAST", 20)
	}
	if b.KeyEvents != nil && *b.KeyEvents == 0 && b.PointerMoves != nil && *b.PointerMoves > 10 {
		add("NO_KEYS", 5)
	}

	if score < 0 { score = 0 }
	if score > 100 { score = 100 }
	verdict := "human"
	if score >= 70 { verdict = "bot" } else if score >= 30 { verdict = "suspicious" }
	return Assessment{score, verdict, codes}
}
