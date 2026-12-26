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
TMP_SHA="$TMP_DIR/unsnitch.mjs.sha256"
BUNDLE_URL="${UNSNITCH_BUNDLE_URL:-https://unsnitch.ai/unsnitch.mjs}"
SHA_URL="${UNSNITCH_SHA_URL:-${BUNDLE_URL}.sha256}"

curl -fsSL "$BUNDLE_URL" -o "$TMP_FILE"
curl -fsSL "$SHA_URL" -o "$TMP_SHA"

EXPECTED_SHA=$(awk '{print $1}' "$TMP_SHA")
if command -v shasum >/dev/null 2>&1; then
  ACTUAL_SHA=$(shasum -a 256 "$TMP_FILE" | awk '{print $1}')
elif command -v sha256sum >/dev/null 2>&1; then
  ACTUAL_SHA=$(sha256sum "$TMP_FILE" | awk '{print $1}')
else
  ACTUAL_SHA=$(node -e "const c=require('crypto'),f=require('fs');console.log(c.createHash('sha256').update(f.readFileSync(process.argv[1])).digest('hex'))" "$TMP_FILE")
fi

if [ -z "$EXPECTED_SHA" ] || [ "$ACTUAL_SHA" != "$EXPECTED_SHA" ]; then
  echo "unsnitch: SHA-256 verification failed (expected $EXPECTED_SHA, got $ACTUAL_SHA)" >&2
  exit 1
fi

node "$TMP_FILE" "$@"
