package argusbot

import (
	"encoding/json"
	"os"
	"testing"
)

func TestVectors(t *testing.T) {
	b, err := os.ReadFile("../spec/vectors/detection-v1.json")
	if err != nil { t.Fatal(err) }
	var v struct {
		Cases []struct {
			Name          string `json:"name"`
			Input         struct {
				Fingerprint Fingerprint `json:"fingerprint"`
				Behavior    Behavior    `json:"behavior"`
			} `json:"input"`
			ExpectVerdict string   `json:"expectVerdict"`
			MinScore      int      `json:"minScore"`
			Codes         []string `json:"codes"`
		} `json:"cases"`
	}
	json.Unmarshal(b, &v)
	for _, c := range v.Cases {
		r := Assess(c.Input.Fingerprint, c.Input.Behavior)
		if r.Verdict != c.ExpectVerdict { t.Errorf("%s verdict %s want %s", c.Name, r.Verdict, c.ExpectVerdict) }
		if r.Score != c.MinScore { t.Errorf("%s score %d want %d", c.Name, r.Score, c.MinScore) }
		for _, code := range c.Codes {
			found := false
			for _, h := range r.Codes { if h == code { found = true } }
			if !found { t.Errorf("%s missing %s", c.Name, code) }
		}
	}
}
