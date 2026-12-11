#!/usr/bin/env bash
# Guard for the free zip. Builds nothing: run bin/build-free.sh first.
# Usage: bash tests/build/free-zip.test.sh [path/to/wee-builder.zip]
set -u

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
ZIP="${1:-$ROOT/dist/wee-builder.zip}"
FAILED=0

fail() {
	echo "FAIL: $1" >&2
	FAILED=1
}

if [ ! -f "$ZIP" ]; then
	echo "FAIL: $ZIP not found. Run bin/build-free.sh first." >&2
	exit 1
fi

LIST="$(unzip -Z1 "$ZIP")" || { echo "FAIL: cannot read $ZIP" >&2; exit 1; }

for required in wee-builder/wee-builder.php wee-builder/build/editor/app.js wee-builder/build/editor/app.asset.php \
	wee-builder/build/editor/app.css wee-builder/assets/canvas.js wee-builder/assets/canvas.css \
	wee-builder/assets/frontend.css wee-builder/src/Admin/EditorPage.php wee-builder/LICENSE-lucide.txt \
	wee-builder/assets/counter.js wee-builder/src/functions.php wee-builder/src/Style/GlobalStyles.php \
	wee-builder/src/Rest/GlobalStylesController.php wee-builder/docs/developer-api.md \
	wee-builder/uninstall.php wee-builder/src/Uninstall.php wee-builder/assets/tabs.js wee-builder/assets/accordion.js \
	wee-builder/assets/nav-menu.js wee-builder/src/Rest/TemplatesController.php wee-builder/src/Templates/Library.php \
	wee-builder/assets/starters/hero.json wee-builder/assets/starters/footer.json wee-builder/assets/starters/images/card-1.svg; do
	if ! printf '%s\n' "$LIST" | grep -Fxq "$required"; then
		fail "required path missing from zip: $required"
	fi
done

check_absent() {
	label="$1"
	pattern="$2"
	hits="$(printf '%s\n' "$LIST" | grep -iE "$pattern" || true)"
	if [ -n "$hits" ]; then
		fail "forbidden $label found in zip:"
		printf '%s\n' "$hits" | sed 's/^/  /' >&2
	fi
}

check_absent 'Pro directory' '(^|/)pro/'
check_absent 'tests directory' '(^|/)tests/'
check_absent 'node_modules' 'node_modules'
check_absent '.github' '(^|/)\.github(/|$)'
check_absent '.wp-env*.json' '(^|/)\.wp-env[^/]*\.json$'
check_absent '.patch-backups' '\.patch-backups'
check_absent '.retired' '\.retired'

# No PHP file may mention the Pro add-on's slug.
TMP="$(mktemp -d "${TMPDIR:-/tmp}/wee-free-zip.XXXXXX")"
trap 'rm -rf "$TMP"' EXIT
unzip -q "$ZIP" -d "$TMP"
pro_hits="$(grep -rl --include='*.php' 'wee-builder-pro' "$TMP" || true)"
if [ -n "$pro_hits" ]; then
	fail "'wee-builder-pro' referenced in PHP files:"
	printf '%s\n' "$pro_hits" | sed 's/^/  /' >&2
fi

if [ "$FAILED" -ne 0 ]; then
	echo "free-zip guard: FAILED" >&2
	exit 1
fi
echo "free-zip guard: OK"
