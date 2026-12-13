# frozen_string_literal: true
require "json"
require_relative "argus_bot"
v = JSON.parse(File.read(ARGV[0]))
fails = 0
v["cases"].each do |c|
  inp = c["input"]
  r = ArgusBot.assess(inp["fingerprint"] || {}, inp["behavior"] || {})
  puts "  FAIL verdict #{c['name']}" if r[:verdict] != c["expectVerdict"]
  fails += 1 if r[:verdict] != c["expectVerdict"]
  puts "  FAIL score #{c['name']}" if r[:score] != c["minScore"]
  fails += 1 if r[:score] != c["minScore"]
  c["codes"].each { |code| (puts "  FAIL code #{c['name']} #{code}"; fails += 1) unless r[:codes].include?(code) }
end
puts fails.zero? ? "BOT-DETECTION (ruby): all cases passed" : "BOT-DETECTION (ruby): #{fails} failures"
exit(fails.zero? ? 0 : 1)
