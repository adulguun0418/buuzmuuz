// Checks the C++ engine against vectors produced by re/buuz.js.
//   node re/gen-vectors.mjs --tsv > vectors.tsv && engine_tests vectors.tsv
#include <windows.h>

#include <cstdio>
#include <fstream>
#include <sstream>
#include <string>

#include "Engine.h"

static std::wstring FromUtf8(const std::string& s) {
    if (s.empty()) return {};
    const int n = MultiByteToWideChar(CP_UTF8, 0, s.data(), static_cast<int>(s.size()), nullptr, 0);
    std::wstring out(static_cast<size_t>(n), L'\0');
    MultiByteToWideChar(CP_UTF8, 0, s.data(), static_cast<int>(s.size()), out.data(), n);
    return out;
}

static std::string ToUtf8(const std::wstring& s) {
    if (s.empty()) return {};
    const int n = WideCharToMultiByte(CP_UTF8, 0, s.data(), static_cast<int>(s.size()), nullptr, 0, nullptr, nullptr);
    std::string out(static_cast<size_t>(n), '\0');
    WideCharToMultiByte(CP_UTF8, 0, s.data(), static_cast<int>(s.size()), out.data(), n, nullptr, nullptr);
    return out;
}

int main(int argc, char** argv) {
    SetConsoleOutputCP(CP_UTF8);
    const char* path = argc > 1 ? argv[1] : "vectors.tsv";
    std::ifstream file(path, std::ios::binary);
    if (!file) {
        std::printf("cannot open %s\n", path);
        return 2;
    }
    std::stringstream buffer;
    buffer << file.rdbuf();
    std::string text = buffer.str();
    if (text.rfind("\xEF\xBB\xBF", 0) == 0) text.erase(0, 3);  // UTF-8 BOM

    int total = 0, failures = 0;
    std::istringstream lines(text);
    std::string line;
    while (std::getline(lines, line)) {
        if (!line.empty() && line.back() == '\r') line.pop_back();
        if (line.empty()) continue;
        const size_t tab = line.find('\t');
        if (tab == std::string::npos) continue;
        const std::wstring input = FromUtf8(line.substr(0, tab));
        const std::wstring want = FromUtf8(line.substr(tab + 1));
        const std::wstring got = buuz::Convert(input);
        ++total;
        if (got != want) {
            if (++failures <= 20) {
                std::printf("FAIL \"%s\": got \"%s\", want \"%s\"\n", ToUtf8(input).c_str(), ToUtf8(got).c_str(),
                            ToUtf8(want).c_str());
            }
        }
    }
    std::printf("%d/%d vectors match re/buuz.js\n", total - failures, total);
    return (failures == 0 && total > 0) ? 0 : 1;
}
