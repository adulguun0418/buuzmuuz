// Flag bits per rule:
//   1  = output case follows input case, letter by letter
//   2  = allowed in a back-vowel ("masculine") word: a, o, u
//   4  = allowed in a front-vowel ("feminine") word: e, ө, ү
//   8  = switches the word to back-vowel from here on
//   16 = switches the word to front-vowel from here on
#include "Engine.h"

#include <windows.h>

#include <algorithm>
#include <cwchar>
#include <vector>

#include "BuuzTable.h"

namespace buuz {
namespace {

constexpr int kMasc = 2;
constexpr int kFem = 4;

const std::vector<size_t>& KeyLengths() {
    static const std::vector<size_t> lengths = [] {
        std::vector<size_t> v;
        for (const auto& rule : kBuuzTable) {
            const size_t n = std::wcslen(rule.key);
            if (std::find(v.begin(), v.end(), n) == v.end()) v.push_back(n);
        }
        std::sort(v.begin(), v.end(), [](size_t a, size_t b) { return a > b; });  // longest first
        return v;
    }();
    return lengths;
}

std::wstring MapCase(const std::wstring& s, DWORD flag) {
    if (s.empty()) return s;
    std::wstring out(s.size() * 2 + 4, L'\0');
    const int n = LCMapStringEx(LOCALE_NAME_INVARIANT, flag, s.c_str(), static_cast<int>(s.size()),
                                out.data(), static_cast<int>(out.size()), nullptr, nullptr, 0);
    if (n <= 0) return s;
    out.resize(static_cast<size_t>(n));
    return out;
}

std::wstring ApplyCase(const std::wstring& src, const wchar_t* out, int flags) {
    if (!(flags & 1)) return out;  // ъ Ъ ь Ь are spelled out explicitly
    std::wstring res = MapCase(out, LCMAP_LOWERCASE);
    size_t j = 0;
    for (wchar_t c : src) {
        const std::wstring s(1, c);
        const std::wstring upper = MapCase(s, LCMAP_UPPERCASE);
        if (MapCase(s, LCMAP_LOWERCASE) == upper) continue;  // not a letter: quotes take no slot
        if (j < res.size() && s == upper) res[j] = MapCase(std::wstring(1, res[j]), LCMAP_UPPERCASE)[0];
        ++j;
    }
    return res;
}

}  // namespace

bool IsComposingKey(wchar_t c) {
    return (c >= L'a' && c <= L'z') || (c >= L'A' && c <= L'Z') || c == L'\'' || c == L'"';
}

bool ContinuesWord(const std::wstring& raw, wchar_t c) {
    const wchar_t last = raw.empty() ? 0 : raw.back();
    if (last == L'-') return c == L's' || c == L'S';
    if (c == L'-') return last == L't' || last == L'T';
    return IsComposingKey(c);
}

std::wstring ConvertWord(const std::wstring& word) {
    int state = kMasc;  // a word starts as back-vowel
    std::wstring out;
    size_t i = 0;
    while (i < word.size()) {
        const BuuzRule* hit = nullptr;
        size_t hitLen = 0;
        for (size_t len : KeyLengths()) {
            if (i + len > word.size()) continue;
            const std::wstring key = MapCase(word.substr(i, len), LCMAP_UPPERCASE);
            for (const auto& rule : kBuuzTable) {
                if (key == rule.key && (rule.flags & state) == state) {
                    hit = &rule;
                    break;
                }
            }
            if (hit) {
                hitLen = len;
                break;
            }
        }
        if (!hit) {  // no rule: pass the character through
            out += word[i++];
            continue;
        }
        if (hit->flags & 16) {
            state = kFem;
        } else if (hit->flags & 8) {
            state = kMasc;
        }
        out += ApplyCase(word.substr(i, hitLen), hit->out, hit->flags);
        i += hitLen;
    }
    return out;
}

std::wstring Convert(const std::wstring& text) {
    std::wstring out;
    std::wstring run;
    for (size_t i = 0; i < text.size(); ++i) {
        const wchar_t c = text[i];
        const bool tsHyphen = c == L'-' && i + 1 < text.size() && ContinuesWord(run, c) &&
                              ContinuesWord(run + c, text[i + 1]);
        if (IsComposingKey(c) || tsHyphen) {
            run += c;
        } else {
            if (!run.empty()) {
                out += ConvertWord(run);
                run.clear();
            }
            out += c;
        }
    }
    if (!run.empty()) out += ConvertWord(run);
    return out;
}

}  // namespace buuz
