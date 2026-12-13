package io.argus.bot;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
/** Argus bot detection (Java) — skeleton mirroring node scoring + spec/vectors. */
public final class Detector {
    private static final Pattern HEADLESS = Pattern.compile("HeadlessChrome|PhantomJS|puppeteer|playwright|selenium", Pattern.CASE_INSENSITIVE);
    private static final Pattern MOBILE = Pattern.compile("Mobile|Android|iPhone|iPad", Pattern.CASE_INSENSITIVE);
    public record Assessment(int score, String verdict, List<String> codes) {}
    public static Assessment assess(Map<String,Object> fp, Map<String,Object> b) {
        int score = 0; List<String> codes = new ArrayList<>();
        if (Boolean.TRUE.equals(fp.get("webdriver"))) { score += 50; codes.add("WEBDRIVER"); }
        String ua = (String) fp.getOrDefault("ua", "");
        if (HEADLESS.matcher(ua).find()) { score += 45; codes.add("HEADLESS_UA"); }
        score = Math.max(0, Math.min(100, score));
        String verdict = score >= 70 ? "bot" : score >= 30 ? "suspicious" : "human";
        return new Assessment(score, verdict, codes);
    }
}
