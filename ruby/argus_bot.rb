# frozen_string_literal: true
# Argus bot-detection — Ruby port (zero deps). Mirrors node scoring + spec/vectors.
require "json"

module ArgusBot
  HEADLESS = /HeadlessChrome|PhantomJS|puppeteer|playwright|selenium/i
  MOBILE = /Mobile|Android|iPhone|iPad/i

  module_function

  def assess(fp, behavior, suspicious: 30, bot: 70)
    reasons = []
    score = 0
    add = ->(code, base) { score += base; reasons << code }

    add.call("WEBDRIVER", 50) if fp["webdriver"] == true
    add.call("NO_PLUGINS", 10) if fp["plugins"] == 0
    ua = fp["ua"] || ""
    add.call("NO_UA", 15) if ua.empty?
    add.call("HEADLESS_UA", 45) if !ua.empty? && ua.match?(HEADLESS)
    mobile = !ua.empty? && ua.match?(MOBILE)
    add.call("UA_TOUCH_MISMATCH", 20) if mobile && fp["touchSupport"] == false
    add.call("DESKTOP_TOUCH_ODD", 5) if !mobile && fp["touchSupport"] == true
    add.call("NO_LANGUAGES", 10) if fp.key?("languages") && (fp["languages"] || []).empty?
    add.call("NO_CORES", 10) if fp["hardwareConcurrency"] == 0

    fim = behavior["firstInteractionMs"]
    if fim
      add.call("INSTANT_INTERACTION", 25) if fim < 50
      add.call("NO_INTERACTION", 15) if fim > 180_000
    end
    pm = behavior["pointerMoves"]
    add.call("FEW_POINTER_MOVES", 20) if pm && pm < 3
    add.call("UNIFORM_TIMING", 25) if behavior.key?("dtVariance") && behavior["dtVariance"] == 0
    add.call("TOO_MANY_REVERSALS", 15) if behavior["reversals"] && behavior["reversals"] > 8
    add.call("TOO_FAST", 20) if behavior["durationMs"] && behavior["durationMs"] < 100
    add.call("NO_KEYS", 5) if behavior["keyEvents"] == 0 && pm && pm > 10

    score = [[score, 0].max, 100].min
    verdict = score >= bot ? "bot" : score >= suspicious ? "suspicious" : "human"
    { score: score, verdict: verdict, codes: reasons }
  end
end
