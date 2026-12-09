// End-to-end check of the installed input method: opens a window with a real
// text box, switches this process to Buuz, types with SendInput (as a keyboard
// would) and reads back what the text box contains.
//   tip_smoke richedit   RichEdit with TSF (how modern apps talk to input methods)
//   tip_smoke edit       classic EDIT control (older apps, through Windows' IMM32 bridge)
#include <windows.h>
#include <msctf.h>
#include <richedit.h>
#include <wrl/client.h>

#include <cstdio>
#include <string>

using Microsoft::WRL::ComPtr;

static const CLSID kClsid = {0x7666a4b2, 0x85ed, 0x45ec, {0xb2, 0x55, 0xa4, 0x09, 0x98, 0x2e, 0xa3, 0xac}};
static const GUID kProfile = {0xf4525e7d, 0x34bf, 0x4994, {0x8f, 0xab, 0x73, 0xb9, 0xc4, 0x97, 0xf9, 0xaf}};
static const LANGID kLang = 0x0450;

static std::string ToUtf8(const std::wstring& s) {
    if (s.empty()) return {};
    const int n = WideCharToMultiByte(CP_UTF8, 0, s.data(), static_cast<int>(s.size()), nullptr, 0, nullptr, nullptr);
    std::string out(static_cast<size_t>(n), '\0');
    WideCharToMultiByte(CP_UTF8, 0, s.data(), static_cast<int>(s.size()), out.data(), n, nullptr, nullptr);
    return out;
}

static void Pump(DWORD ms) {
    const ULONGLONG end = GetTickCount64() + ms;
    do {
        MSG msg;
        while (PeekMessageW(&msg, nullptr, 0, 0, PM_REMOVE)) {
            TranslateMessage(&msg);
            DispatchMessageW(&msg);
        }
        Sleep(5);
    } while (GetTickCount64() < end);
}

static void SendKey(WORD vk, bool up) {
    INPUT in = {};
    in.type = INPUT_KEYBOARD;
    in.ki.wVk = vk;
    in.ki.wScan = static_cast<WORD>(MapVirtualKeyW(vk, MAPVK_VK_TO_VSC));
    in.ki.dwFlags = up ? KEYEVENTF_KEYUP : 0;
    SendInput(1, &in, sizeof(in));
}

static void Tap(WORD vk, bool shift) {
    if (shift) SendKey(VK_SHIFT, false);
    SendKey(vk, false);
    SendKey(vk, true);
    if (shift) SendKey(VK_SHIFT, true);
    Pump(40);
}

// '|' pauses 1.5 s (slow typing), '\b' is Backspace, '\x1b' is Esc.
static void Type(const std::wstring& keys) {
    for (wchar_t c : keys) {
        if (c >= L'a' && c <= L'z') Tap(static_cast<WORD>(c - L'a' + 'A'), false);
        else if (c >= L'A' && c <= L'Z') Tap(static_cast<WORD>(c), true);
        else if (c == L' ') Tap(VK_SPACE, false);
        else if (c == L'\'') Tap(VK_OEM_7, false);
        else if (c == L'"') Tap(VK_OEM_7, true);
        else if (c == L',') Tap(VK_OEM_COMMA, false);
        else if (c == L'.') Tap(VK_OEM_PERIOD, false);
        else if (c == L'-') Tap(VK_OEM_MINUS, false);
        else if (c == L'\b') Tap(VK_BACK, false);
        else if (c == L'\x1b') Tap(VK_ESCAPE, false);
        else if (c == L'|') Pump(1500);
    }
}

static void ClickCenter(HWND hwnd) {
    RECT r;
    GetWindowRect(hwnd, &r);
    SetCursorPos((r.left + r.right) / 2, (r.top + r.bottom) / 2);
    INPUT in[2] = {};
    in[0].type = in[1].type = INPUT_MOUSE;
    in[0].mi.dwFlags = MOUSEEVENTF_LEFTDOWN;
    in[1].mi.dwFlags = MOUSEEVENTF_LEFTUP;
    SendInput(2, in, sizeof(INPUT));
    Pump(200);
}

static std::wstring GetText(HWND edit) {
    const int n = GetWindowTextLengthW(edit);
    std::wstring s(static_cast<size_t>(n) + 1, L'\0');
    GetWindowTextW(edit, s.data(), n + 1);
    s.resize(static_cast<size_t>(n));
    return s;
}

int wmain(int argc, wchar_t** argv) {
    SetConsoleOutputCP(CP_UTF8);
    const bool richEdit = !(argc > 1 && std::wstring(argv[1]) == L"edit");
    std::printf("== %s, %d-bit process\n", richEdit ? "RichEdit (TSF)" : "EDIT (IMM32 bridge)",
                static_cast<int>(sizeof(void*) * 8));

    CoInitializeEx(nullptr, COINIT_APARTMENTTHREADED);
    LoadLibraryW(L"Msftedit.dll");

    WNDCLASSW wc = {};
    wc.lpfnWndProc = DefWindowProcW;
    wc.hInstance = GetModuleHandleW(nullptr);
    wc.lpszClassName = L"BuuzSmoke";
    wc.hbrBackground = reinterpret_cast<HBRUSH>(COLOR_WINDOW + 1);
    RegisterClassW(&wc);
    HWND frame = CreateWindowExW(WS_EX_TOPMOST, wc.lpszClassName, L"Buuz smoke test", WS_OVERLAPPEDWINDOW | WS_VISIBLE,
                                100, 100, 640, 320, nullptr, nullptr, wc.hInstance, nullptr);
    HWND edit = CreateWindowExW(0, richEdit ? MSFTEDIT_CLASS : L"EDIT", L"",
                                WS_CHILD | WS_VISIBLE | WS_BORDER | ES_MULTILINE | ES_AUTOVSCROLL, 10, 10, 600, 250,
                                frame, nullptr, wc.hInstance, nullptr);
    if (!frame || !edit) {
        std::printf("could not create windows\n");
        return 2;
    }
    if (richEdit) SendMessageW(edit, EM_SETEDITSTYLE, SES_USECTF, SES_USECTF);
    Pump(300);
    ClickCenter(edit);  // makes the window foreground and focuses the text box
    SetFocus(edit);
    std::printf("foreground: %s\n", GetForegroundWindow() == frame ? "yes" : "no");

    ComPtr<ITfInputProcessorProfileMgr> profiles;
    HRESULT hr = CoCreateInstance(CLSID_TF_InputProcessorProfiles, nullptr, CLSCTX_INPROC_SERVER,
                                  IID_PPV_ARGS(&profiles));
    if (SUCCEEDED(hr)) {
        hr = profiles->ActivateProfile(TF_PROFILETYPE_INPUTPROCESSOR, kLang, kClsid, kProfile, nullptr,
                                       TF_IPPMF_FORPROCESS | TF_IPPMF_DONTCARECURRENTINPUTLANGUAGE);
    }
    std::printf("ActivateProfile: 0x%08lx\n", static_cast<unsigned long>(hr));
    Pump(500);
    if (profiles) {
        TF_INPUTPROCESSORPROFILE active = {};
        if (SUCCEEDED(profiles->GetActiveProfile(GUID_TFCAT_TIP_KEYBOARD, &active))) {
            std::printf("active profile is Buuz: %s\n", IsEqualCLSID(active.clsid, kClsid) ? "yes" : "no");
        }
    }

    struct Case {
        const wchar_t* keys;
        const wchar_t* want;
        const char* name;
    };
    const Case cases[] = {
        {L"Sain baina uu ", L"Сайн байна уу ", "words"},
        {L"khoyor chamd ", L"хоёр чамд ", "kh / yo / ch"},
        {L"y|a ", L"я ", "slow ya (1.5 s pause) is still я"},
        {L"Ulaanbaatar, Mongol.", L"Улаанбаатар, Монгол.", "punctuation finishes the word"},
        {L"khoyor\br ", L"хоёр ", "Backspace edits the Latin"},
        {L"buuz\x1b ", L"buuz ", "Esc keeps Latin"},
        {L"qndqr hwreh ", L"өндөр хүрэх ", "q / w"},
        {L"SHAR ob\"yekt ", L"ШАР объект ", "capitals and ъ"},
        {L"tsetseg Bat-saikhan bat-ulzii ", L"цэцэг Батсайхан бат-улзий ", "ts / t-s / other hyphens"},
    };

    int failures = 0;
    for (const Case& c : cases) {
        SetWindowTextW(edit, L"");
        SetFocus(edit);
        Pump(100);
        Type(c.keys);
        Pump(300);
        const std::wstring got = GetText(edit);
        const bool ok = got == c.want;
        if (!ok) ++failures;
        std::printf("%s %-36s got \"%s\"%s%s%s\n", ok ? "PASS" : "FAIL", c.name, ToUtf8(got).c_str(),
                    ok ? "" : ", want \"", ok ? "" : ToUtf8(c.want).c_str(), ok ? "" : "\"");
    }
    DestroyWindow(frame);
    CoUninitialize();
    std::printf("%d/%d cases passed\n", static_cast<int>(ARRAYSIZE(cases)) - failures,
                static_cast<int>(ARRAYSIZE(cases)));
    return failures == 0 ? 0 : 1;
}
