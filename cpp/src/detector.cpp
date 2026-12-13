#include "detector.hpp"
#include <algorithm>
#include <cctype>
namespace argus {
static bool contains_ci(const std::string& h, const std::string& n) {
    std::string a = h, b = n;
    std::transform(a.begin(), a.end(), a.begin(), ::tolower);
    std::transform(b.begin(), b.end(), b.begin(), ::tolower);
    return a.find(b) != std::string::npos;
}
Assessment assess_bot(const std::string& ua, bool webdriver, int plugins) {
    int score = 0; std::vector<std::string> codes;
    if (webdriver) { score += 50; codes.push_back("WEBDRIVER"); }
    if (plugins == 0) { score += 10; codes.push_back("NO_PLUGINS"); }
    if (contains_ci(ua, "headlesschrome") || contains_ci(ua, "puppeteer")) { score += 45; codes.push_back("HEADLESS_UA"); }
    score = std::clamp(score, 0, 100);
    std::string verdict = score >= 70 ? "bot" : score >= 30 ? "suspicious" : "human";
    return {score, verdict, codes};
}
}
