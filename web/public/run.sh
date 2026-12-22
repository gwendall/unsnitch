#!/bin/sh
# unsnitch URL runner - https://unsnitch.ai
# Inspect the source before running: https://unsnitch.ai/unsnitch.mjs
set -eu

if ! command -v node >/dev/null 2>&1; then
  echo "unsnitch requires Node.js >= 20 (https://nodejs.org)" >&2
  exit 1
fi

NODE_MAJOR=$(node -p "process.versions.node.split('.')[0]")
if [ "$NODE_MAJOR" -lt 20 ]; then
  echo "unsnitch requires Node.js >= 20 (found $(node -v))" >&2
  exit 1
fi

TMP_DIR=$(mktemp -d "${TMPDIR:-/tmp}/unsnitch.XXXXXX")
cleanup() {
  rm -rf "$TMP_DIR"
}
trap cleanup EXIT INT TERM

TMP_FILE="$TMP_DIR/unsnitch.mjs"
BUNDLE_URL="${UNSNITCH_BUNDLE_URL:-https://unsnitch.ai/unsnitch.mjs}"
curl -fsSL "$BUNDLE_URL" -o "$TMP_FILE"
node "$TMP_FILE" "$@"
