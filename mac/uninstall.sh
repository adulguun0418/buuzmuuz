#!/usr/bin/env bash
# Removes Buuzmuuz for the current user (and Buuz.app, its old name).
set -euo pipefail
DIR="$HOME/Library/Input Methods"
pkill -x Buuzmuuz 2>/dev/null || true
pkill -x Buuz 2>/dev/null || true
rm -rf "$DIR/Buuzmuuz.app" "$DIR/Buuz.app"
echo "Removed $DIR/Buuzmuuz.app."
echo "Remove it from System Settings → Keyboard → Text Input → Edit… if it is still listed, then log out and back in."
