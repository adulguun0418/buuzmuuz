// regsvr32 BuuzTIP.dll        registers the COM class, the TSF profile and categories (needs admin)
// regsvr32 /u BuuzTIP.dll     removes them
// rundll32 BuuzTIP.dll,InstallForUser    adds Buuzmuuz to the current user's keyboards
// rundll32 BuuzTIP.dll,UninstallForUser  removes it again
#include <windows.h>
#include <msctf.h>
#include <olectl.h>
#include <wrl/client.h>

#include <cstdio>
#include <cwchar>

#include "Globals.h"

using Microsoft::WRL::ComPtr;

namespace {

const GUID* const kCategories[] = {
    &GUID_TFCAT_TIP_KEYBOARD,
    &GUID_TFCAT_DISPLAYATTRIBUTEPROVIDER,
    &GUID_TFCAT_TIPCAP_UIELEMENTENABLED,
    &GUID_TFCAT_TIPCAP_COMLESS,
    &GUID_TFCAT_TIPCAP_IMMERSIVESUPPORT,
    &GUID_TFCAT_TIPCAP_SYSTRAYSUPPORT,
};

constexpr wchar_t kDescription[] = L"Buuzmuuz";
// US keyboard for keys Buuzmuuz doesn't take (digits, punctuation), instead of the Mongolian layout.
const HKL kUsLayout = reinterpret_cast<HKL>(static_cast<ULONG_PTR>(0x04090409));

struct ComInit {
    HRESULT hr = CoInitializeEx(nullptr, COINIT_APARTMENTTHREADED);
    ~ComInit() {
        if (SUCCEEDED(hr)) CoUninitialize();
    }
};

void ClsidKeyPath(wchar_t* path, size_t size) {
    wchar_t clsid[40];
    StringFromGUID2(CLSID_BuuzTextService, clsid, ARRAYSIZE(clsid));
    swprintf_s(path, size, L"SOFTWARE\\Classes\\CLSID\\%s", clsid);
}

bool SetString(HKEY key, const wchar_t* name, const wchar_t* value) {
    const DWORD bytes = static_cast<DWORD>((wcslen(value) + 1) * sizeof(wchar_t));
    return RegSetValueExW(key, name, 0, REG_SZ, reinterpret_cast<const BYTE*>(value), bytes) == ERROR_SUCCESS;
}

bool RegisterComServer(const wchar_t* dllPath) {
    wchar_t path[128];
    ClsidKeyPath(path, ARRAYSIZE(path));
    HKEY clsidKey = nullptr;
    if (RegCreateKeyExW(HKEY_LOCAL_MACHINE, path, 0, nullptr, 0, KEY_WRITE, nullptr, &clsidKey, nullptr) !=
        ERROR_SUCCESS) {
        return false;
    }
    bool ok = SetString(clsidKey, nullptr, kDescription);
    HKEY serverKey = nullptr;
    if (ok && RegCreateKeyExW(clsidKey, L"InprocServer32", 0, nullptr, 0, KEY_WRITE, nullptr, &serverKey,
                              nullptr) == ERROR_SUCCESS) {
        ok = SetString(serverKey, nullptr, dllPath) && SetString(serverKey, L"ThreadingModel", L"Apartment");
        RegCloseKey(serverKey);
    } else {
        ok = false;
    }
    RegCloseKey(clsidKey);
    return ok;
}

void UnregisterComServer() {
    wchar_t path[128];
    ClsidKeyPath(path, ARRAYSIZE(path));
    RegDeleteTreeW(HKEY_LOCAL_MACHINE, path);
}

HRESULT RegisterProfile(const wchar_t* dllPath) {
    ComPtr<ITfInputProcessorProfileMgr> profiles;
    HRESULT hr = CoCreateInstance(CLSID_TF_InputProcessorProfiles, nullptr, CLSCTX_INPROC_SERVER,
                                  IID_PPV_ARGS(&profiles));
    if (FAILED(hr)) return hr;
    return profiles->RegisterProfile(CLSID_BuuzTextService, kBuuzLangId, GUID_BuuzProfile, kDescription,
                                     static_cast<ULONG>(wcslen(kDescription)), dllPath,
                                     static_cast<ULONG>(wcslen(dllPath)), 0 /* first icon in the DLL */,
                                     kUsLayout, 0, TRUE, 0);
}

void UnregisterProfile() {
    ComPtr<ITfInputProcessorProfileMgr> profileMgr;
    if (SUCCEEDED(CoCreateInstance(CLSID_TF_InputProcessorProfiles, nullptr, CLSCTX_INPROC_SERVER,
                                   IID_PPV_ARGS(&profileMgr)))) {
        profileMgr->UnregisterProfile(CLSID_BuuzTextService, kBuuzLangId, GUID_BuuzProfile, 0);
    }
    // UnregisterProfile leaves the text service's own entry (HKLM\...\CTF\TIP\{CLSID}); this removes it.
    ComPtr<ITfInputProcessorProfiles> profiles;
    if (SUCCEEDED(CoCreateInstance(CLSID_TF_InputProcessorProfiles, nullptr, CLSCTX_INPROC_SERVER,
                                   IID_PPV_ARGS(&profiles)))) {
        profiles->Unregister(CLSID_BuuzTextService);
    }
}

HRESULT RegisterCategories(bool add) {
    ComPtr<ITfCategoryMgr> categories;
    HRESULT hr =
        CoCreateInstance(CLSID_TF_CategoryMgr, nullptr, CLSCTX_INPROC_SERVER, IID_PPV_ARGS(&categories));
    if (FAILED(hr)) return hr;
    for (const GUID* category : kCategories) {
        hr = add ? categories->RegisterCategory(CLSID_BuuzTextService, *category, CLSID_BuuzTextService)
                 : categories->UnregisterCategory(CLSID_BuuzTextService, *category, CLSID_BuuzTextService);
        if (add && FAILED(hr)) return hr;
    }
    return S_OK;
}

// "0450:{CLSID}{profile}", the form InstallLayoutOrTip takes.
void InstallLayoutOrTipForUser(DWORD flags) {
    using InstallLayoutOrTipFn = BOOL(WINAPI*)(LPCWSTR, DWORD);
    HMODULE input = LoadLibraryExW(L"input.dll", nullptr, LOAD_LIBRARY_SEARCH_SYSTEM32);
    if (!input) return;
    auto install = reinterpret_cast<InstallLayoutOrTipFn>(GetProcAddress(input, "InstallLayoutOrTip"));
    if (install) {
        wchar_t clsid[40], profile[40], spec[128];
        StringFromGUID2(CLSID_BuuzTextService, clsid, ARRAYSIZE(clsid));
        StringFromGUID2(GUID_BuuzProfile, profile, ARRAYSIZE(profile));
        swprintf_s(spec, L"%04X:%s%s", kBuuzLangId, clsid, profile);
        install(spec, flags);
    }
    FreeLibrary(input);
}

constexpr DWORD kIlotUninstall = 0x00000001;

}  // namespace

STDAPI DllRegisterServer() {
    ComInit com;
    wchar_t dllPath[MAX_PATH];
    if (!GetModuleFileNameW(g_hInst, dllPath, ARRAYSIZE(dllPath))) return HRESULT_FROM_WIN32(GetLastError());
    if (!RegisterComServer(dllPath)) return SELFREG_E_CLASS;
    HRESULT hr = RegisterProfile(dllPath);
    if (SUCCEEDED(hr)) hr = RegisterCategories(true);
    if (FAILED(hr)) {
        RegisterCategories(false);
        UnregisterProfile();
        UnregisterComServer();
    }
    return hr;
}

STDAPI DllUnregisterServer() {
    ComInit com;
    RegisterCategories(false);
    UnregisterProfile();
    UnregisterComServer();
    return S_OK;
}

extern "C" void CALLBACK InstallForUser(HWND, HINSTANCE, LPSTR, int) { InstallLayoutOrTipForUser(0); }

extern "C" void CALLBACK UninstallForUser(HWND, HINSTANCE, LPSTR, int) {
    InstallLayoutOrTipForUser(kIlotUninstall);
}
