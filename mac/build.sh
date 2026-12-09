#!/usr/bin/env bash
# Builds build/Buuz.app (universal: Apple Silicon + Intel, ad-hoc signed) and
# build/Buuz-mac.zip. Needs only the Xcode Command Line Tools (xcode-select --install).
set -euo pipefail
cd "$(dirname "$0")"

VERSION="${VERSION:-1.0.0}"
OUT=build
APP="$OUT/Buuz.app"
SWIFTC=(xcrun --sdk macosx swiftc)

rm -rf "$OUT"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"

for arch in arm64 x86_64; do
  "${SWIFTC[@]}" -O -module-name Buuz -target "$arch-apple-macos11.0" \
    -framework Cocoa -framework InputMethodKit -framework Carbon \
    Sources/*.swift -o "$OUT/Buuz-$arch"
done
lipo -create "$OUT/Buuz-arm64" "$OUT/Buuz-x86_64" -output "$APP/Contents/MacOS/Buuz"

sed "s/__VERSION__/$VERSION/g" Resources/Info.plist > "$APP/Contents/Info.plist"
plutil -lint "$APP/Contents/Info.plist"

"${SWIFTC[@]}" scripts/make-icon.swift -o "$OUT/make-icon"
"$OUT/make-icon" "$APP/Contents/Resources/icon.tiff"

codesign --force --sign - "$APP"
codesign --verify --verbose "$APP"

# Release zip: Buuz-mac/{Buuz.app, install.sh, uninstall.sh, README.txt}
PKG="$OUT/Buuz-mac"
mkdir -p "$PKG"
cp -R "$APP" "$PKG/"
cp install.sh uninstall.sh "$PKG/"
cp README.txt "$PKG/"
(cd "$OUT" && ditto -c -k --keepParent Buuz-mac Buuz-mac.zip)
echo "Built $APP and $OUT/Buuz-mac.zip (version $VERSION)"
