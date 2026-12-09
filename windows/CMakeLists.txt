cmake_minimum_required(VERSION 3.20)

set(BUUZ_VERSION "1.0.0" CACHE STRING "Version stamped into BuuzTIP.dll")
project(Buuz VERSION ${BUUZ_VERSION} LANGUAGES CXX RC)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
# Static C runtime: the DLL is loaded into every app and must not need the VC++ redistributable.
set(CMAKE_MSVC_RUNTIME_LIBRARY "MultiThreaded$<$<CONFIG:Debug>:Debug>")

add_compile_definitions(UNICODE _UNICODE _WIN32_WINNT=0x0A00 WINVER=0x0A00)
add_compile_options("$<$<COMPILE_LANGUAGE:CXX>:/W4;/permissive-;/utf-8;/EHsc>")

configure_file(src/version.h.in ${CMAKE_CURRENT_BINARY_DIR}/version.h @ONLY)

# Transliteration engine, shared by the input method and the tests.
add_library(buuz_engine STATIC src/Engine.cpp)
target_include_directories(buuz_engine PUBLIC src)

# The input method (TSF text input processor).
add_library(BuuzTIP SHARED
  src/Dll.cpp
  src/Globals.cpp
  src/TextService.cpp
  src/DisplayAttribute.cpp
  src/Register.cpp
  src/BuuzTIP.def
  src/BuuzTIP.rc)
target_include_directories(BuuzTIP PRIVATE src ${CMAKE_CURRENT_BINARY_DIR})
target_link_libraries(BuuzTIP PRIVATE buuz_engine uuid ole32 oleaut32 advapi32 user32)

# Engine checked against vectors from re/buuz.js.
add_executable(engine_tests tests/engine_tests.cpp)
target_link_libraries(engine_tests PRIVATE buuz_engine)

# End-to-end check: types into real text boxes with Buuz active.
add_executable(tip_smoke tests/tip_smoke.cpp)
target_link_libraries(tip_smoke PRIVATE ole32 user32 uuid)
