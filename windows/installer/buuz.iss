; Inno Setup script for the Buuz input method.
;   ISCC /DAppVersion=1.0.0 windows\installer\buuz.iss
; Expects the DLLs from:  cmake --build windows/build/x64|x86 --config Release

#ifndef AppVersion
  #define AppVersion "1.0.0"
#endif
#define BuildDir "..\build"

[Setup]
AppId={{2D4D7A92-DC96-4575-A5B9-9D7DA2E79D58}
AppName=Buuz
AppVersion={#AppVersion}
AppVerName=Buuz {#AppVersion}
AppPublisher=adulguun0418
VersionInfoVersion={#AppVersion}
VersionInfoDescription=Buuz Mongolian Cyrillic input method setup
DefaultDirName={autopf}\Buuz
DisableDirPage=yes
DisableProgramGroupPage=yes
PrivilegesRequired=admin
; 64-bit Windows on Intel/AMD. Both the 64-bit and the 32-bit DLL are installed, so
; 32-bit apps get Buuz too.
ArchitecturesAllowed=x64os
ArchitecturesInstallIn64BitMode=x64os
MinVersion=10.0
OutputDir={#BuildDir}\installer
OutputBaseFilename=Buuz-Setup-{#AppVersion}
SetupIconFile=..\src\buuz.ico
UninstallDisplayIcon={app}\x64\BuuzTIP.dll,0
UninstallDisplayName=Buuz (Mongolian Cyrillic input method)
WizardStyle=modern
Compression=lzma2
SolidCompression=yes
; The DLL is loaded by every app that has a text box; don't ask to close them.
; A DLL in use is replaced at the next restart instead.
CloseApplications=no

[Languages]
Name: "en"; MessagesFile: "compiler:Default.isl"

[Files]
; The 64-bit DLL is registered last, so the shared TSF profile points at its icon.
Source: "{#BuildDir}\x86\Release\BuuzTIP.dll"; DestDir: "{app}\x86"; Flags: ignoreversion regserver restartreplace uninsrestartdelete 32bit
Source: "{#BuildDir}\x64\Release\BuuzTIP.dll"; DestDir: "{app}\x64"; Flags: ignoreversion regserver restartreplace uninsrestartdelete 64bit
Source: "..\README.txt"; DestDir: "{app}"; Flags: ignoreversion isreadme

[Run]
; Add Buuz to the keyboards of the user who ran the installer.
Filename: "{sys}\rundll32.exe"; Parameters: """{app}\x64\BuuzTIP.dll"",InstallForUser"; Flags: runasoriginaluser runhidden; StatusMsg: "Adding Buuz to your keyboards..."

[UninstallRun]
Filename: "{sys}\rundll32.exe"; Parameters: """{app}\x64\BuuzTIP.dll"",UninstallForUser"; Flags: runhidden; RunOnceId: "RemoveBuuzKeyboard"
