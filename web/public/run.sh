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

TMP_FILE=$(mktemp "${TMPDIR:-/tmp}/unsnitch.XXXXXX.mjs")
trap 'rm -f "$TMP_FILE"' EXIT INT TERM

curl -fsSL "https://unsnitch.ai/unsnitch.mjs" -o "$TMP_FILE"
exec node "$TMP_FILE" "$@"
