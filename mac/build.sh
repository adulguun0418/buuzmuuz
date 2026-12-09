#!/usr/bin/env bash
# Builds build/Buuzmuuz.app (universal: Apple Silicon + Intel, ad-hoc signed) and
# build/Buuzmuuz-mac.zip. Needs only the Xcode Command Line Tools (xcode-select --install).
set -euo pipefail
cd "$(dirname "$0")"

VERSION="${VERSION:-1.0.0}"
OUT=build
APP="$OUT/Buuzmuuz.app"
SWIFTC=(xcrun --sdk macosx swiftc)

rm -rf "$OUT"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"

for arch in arm64 x86_64; do
  "${SWIFTC[@]}" -O -module-name Buuz -target "$arch-apple-macos11.0" \
    -framework Cocoa -framework InputMethodKit -framework Carbon \
    Sources/*.swift -o "$OUT/Buuzmuuz-$arch"
done
lipo -create "$OUT/Buuzmuuz-arm64" "$OUT/Buuzmuuz-x86_64" -output "$APP/Contents/MacOS/Buuzmuuz"

sed "s/__VERSION__/$VERSION/g" Resources/Info.plist > "$APP/Contents/Info.plist"
plutil -lint "$APP/Contents/Info.plist"

"${SWIFTC[@]}" scripts/make-icon.swift -o "$OUT/make-icon"
"$OUT/make-icon" "$APP/Contents/Resources/icon.tiff"

codesign --force --sign - "$APP"
codesign --verify --verbose "$APP"

# Release zip: Buuzmuuz-mac/{Buuzmuuz.app, install.sh, uninstall.sh, README.txt}
PKG="$OUT/Buuzmuuz-mac"
mkdir -p "$PKG"
cp -R "$APP" "$PKG/"
cp install.sh uninstall.sh "$PKG/"
cp README.txt "$PKG/"
(cd "$OUT" && ditto -c -k --keepParent Buuzmuuz-mac Buuzmuuz-mac.zip)
echo "Built $APP and $OUT/Buuzmuuz-mac.zip (version $VERSION)"
