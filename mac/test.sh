#!/usr/bin/env bash
# Checks the Swift engine against the reference JS engine. Needs Node.js.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p build
node scripts/gen-table.mjs --check
node scripts/gen-vectors.mjs > build/vectors.json
xcrun --sdk macosx swiftc -O Sources/BuuzEngine.swift Sources/BuuzTable.swift Tests/main.swift \
  -o build/engine-tests
build/engine-tests build/vectors.json
