#pragma once
#include <windows.h>
#include <msctf.h>

extern HINSTANCE g_hInst;

// Live COM objects + server locks; the DLL may unload when this is zero.
void DllAddRef();
void DllRelease();
bool DllInUse();

extern const CLSID CLSID_BuuzTextService;
extern const GUID GUID_BuuzProfile;
extern const GUID GUID_BuuzDisplayAttribute;

// Mongolian (Cyrillic, Mongolia), 0x0450.
constexpr LANGID kBuuzLangId = MAKELANGID(LANG_MONGOLIAN, SUBLANG_MONGOLIAN_CYRILLIC_MONGOLIA);
