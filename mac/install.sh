#!/usr/bin/env bash
# Installs Buuzmuuz for the current user. Run from the unzipped folder:  bash install.sh
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
SRC="${1:-}"
if [ -z "$SRC" ]; then
  if [ -d "$HERE/Buuzmuuz.app" ]; then SRC="$HERE/Buuzmuuz.app"; else SRC="$HERE/build/Buuzmuuz.app"; fi
fi
[ -d "$SRC" ] || { echo "Buuzmuuz.app not found (looked for $SRC)"; exit 1; }

DEST="$HOME/Library/Input Methods"
mkdir -p "$DEST"
# Stop the running copy before replacing it. Older versions were called Buuz.app;
# it has the same bundle ID, so remove it too or the system sees two copies.
pkill -x Buuzmuuz 2>/dev/null || true
pkill -x Buuz 2>/dev/null || true
rm -rf "$DEST/Buuzmuuz.app" "$DEST/Buuz.app"
cp -R "$SRC" "$DEST/"
# Downloaded files are quarantined; an input method can't be confirmed in a dialog, so clear it.
xattr -dr com.apple.quarantine "$DEST/Buuzmuuz.app" 2>/dev/null || true

"$DEST/Buuzmuuz.app/Contents/MacOS/Buuzmuuz" --register

cat <<'EOF'

Buuzmuuz is installed in ~/Library/Input Methods.
Switch to it from the input menu in the menu bar (or Ctrl+Space).
If it isn't there: System Settings → Keyboard → Text Input → Edit… → + → Mongolian → Buuzmuuz.
If it still doesn't appear, log out and back in once.
EOF
