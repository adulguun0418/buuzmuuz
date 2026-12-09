#!/usr/bin/env bash
# Installs Buuz for the current user. Run from the unzipped folder:  bash install.sh
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
SRC="${1:-}"
if [ -z "$SRC" ]; then
  if [ -d "$HERE/Buuz.app" ]; then SRC="$HERE/Buuz.app"; else SRC="$HERE/build/Buuz.app"; fi
fi
[ -d "$SRC" ] || { echo "Buuz.app not found (looked for $SRC)"; exit 1; }

DEST="$HOME/Library/Input Methods"
mkdir -p "$DEST"
pkill -x Buuz 2>/dev/null || true   # stop the running copy before replacing it
rm -rf "$DEST/Buuz.app"
cp -R "$SRC" "$DEST/"
# Downloaded files are quarantined; an input method can't be confirmed in a dialog, so clear it.
xattr -dr com.apple.quarantine "$DEST/Buuz.app" 2>/dev/null || true

"$DEST/Buuz.app/Contents/MacOS/Buuz" --register

cat <<'EOF'

Buuz is installed in ~/Library/Input Methods.
Switch to it from the input menu in the menu bar (or Ctrl+Space).
If it isn't there: System Settings → Keyboard → Text Input → Edit… → + → Mongolian → Buuz.
If it still doesn't appear, log out and back in once.
EOF
