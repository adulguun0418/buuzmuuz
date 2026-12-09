// C++ port of re/buuz.js: the Buuz IME v1.0.4 transliteration engine.
#pragma once
#include <string>

namespace buuz {

// Keys that go into the word being composed; anything else finishes it.
bool IsComposingKey(wchar_t c);

// Converts one word, as the IME sees it while composing.
std::wstring ConvertWord(const std::wstring& word);

// Converts running text: each run of composing keys is one word.
std::wstring Convert(const std::wstring& text);

}  // namespace buuz
