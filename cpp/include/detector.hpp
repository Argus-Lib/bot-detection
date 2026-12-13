#pragma once
#include <string>
#include <vector>
namespace argus {
struct Assessment { int score; std::string verdict; std::vector<std::string> codes; };
Assessment assess_bot(const std::string& ua, bool webdriver, int plugins);
}
