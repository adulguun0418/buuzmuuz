#!/usr/bin/env bash
# Removes Buuz for the current user.
set -euo pipefail
APP="$HOME/Library/Input Methods/Buuz.app"
pkill -x Buuz 2>/dev/null || true
rm -rf "$APP"
echo "Removed $APP."
echo "Remove it from System Settings → Keyboard → Text Input → Edit… if it is still listed, then log out and back in."
