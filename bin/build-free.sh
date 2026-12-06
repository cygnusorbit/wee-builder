#!/usr/bin/env bash
# Build dist/wee-builder.zip: the free (WordPress.org) package of Wee-Builder Core.
# Works with bash 3.2 (macOS) and Linux. Set WEE_SKIP_BUILD=1 to reuse an existing build/.
set -eu

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

for tool in rsync zip; do
	if ! command -v "$tool" >/dev/null 2>&1; then
		echo "build-free: required tool not found: $tool" >&2
		exit 1
	fi
done

if [ "${WEE_SKIP_BUILD:-}" != "1" ]; then
	npm run build
fi

if [ ! -f build/editor/app.js ]; then
	echo "build-free: build/editor/app.js is missing; run npm run build." >&2
	exit 1
fi

STAGE="$(mktemp -d "${TMPDIR:-/tmp}/wee-builder-free.XXXXXX")"
trap 'rm -rf "$STAGE"' EXIT
mkdir -p "$STAGE/wee-builder"

# Exclusions come first (first match wins), then the allow-list, then a catch-all exclude.
rsync -a -m \
	--exclude-from="$ROOT/.distignore" \
	--include='/wee-builder.php' \
	--include='/uninstall.php' \
	--include='/readme.txt' \
	--include='/LICENSE-lucide.txt' \
	--include='/src/' --include='/src/**' \
	--include='/build/' --include='/build/**' \
	--include='/assets/' --include='/assets/**' \
	--include='/docs/' --include='/docs/**' \
	--include='/languages/' --include='/languages/**' \
	--exclude='/*' \
	"$ROOT/" "$STAGE/wee-builder/"

mkdir -p "$ROOT/dist"
rm -f "$ROOT/dist/wee-builder.zip"
(cd "$STAGE" && zip -q -r -X "$ROOT/dist/wee-builder.zip" wee-builder)

echo "build-free: wrote dist/wee-builder.zip"
