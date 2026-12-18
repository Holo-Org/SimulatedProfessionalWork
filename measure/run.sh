#!/usr/bin/env bash
# Runs both prototypes in each of the prototype flake's shells, then the two controls:
# a board that leaves the dragged element where dnd-kit put it, and an npm Playwright
# that does not match nixpkgs' driver. Writes into a copy of prototype/, so the
# checkout stays clean. Usage: bash measure/run.sh > measure/run.out 2>&1
set -u
here=$(cd "$(dirname "$0")/.." && pwd)
work=$(mktemp -d)
cp -R "$here/prototype/." "$work/"
cd "$work"
filter() { grep -v -e '^fetching' -e '^copying' -e '^building' -e '^\s*$'; }

# The flake is read from the checkout, whose prototype/ has no node_modules to copy.
in_shell() { nix develop "path:$here/prototype#$1" -c bash -c "$2" 2>&1 | filter; }
mkdir -p "$here/measure/screenshots"

in_shell default 'echo "bun $(bun --version), node $(node --version), PLAYWRIGHT_BROWSERS_PATH:"; ls "$PLAYWRIGHT_BROWSERS_PATH"
  (cd pw && bun install --frozen-lockfile >/dev/null && bunx playwright --version)
  (cd vb && bun install --frozen-lockfile >/dev/null && node_modules/.bin/vitest --version)'

for s in default chromium-both browsers-chromium; do
	echo "=== shell .#$s: Playwright Test"
	in_shell "$s" 'cd pw && bunx playwright test 2>&1 | grep -E "✓|✘|passed|failed|Error:" | head -4'
	echo "=== shell .#$s: Vitest browser mode"
	in_shell "$s" 'cd vb && bun run test 2>&1 | grep -E "Tests |Error:" | head -4'
	if [ "$s" = default ]; then
		cp pw/test-results/*/board.png "$here/measure/screenshots/playwright-test-board.png"
		cp pw/screenshots/list-doing.png "$here/measure/screenshots/playwright-test-list.png"
		cp vb/screenshots/board.png "$here/measure/screenshots/vitest-browser-board.png"
		cp vb/screenshots/list-doing.png "$here/measure/screenshots/vitest-browser-list.png"
	fi
done

echo "=== control: the board does not put the element back (NORESTORE)"
in_shell default 'cd pw && NORESTORE=1 bunx playwright test 2>&1 | grep -E "Error:|^\s+[-+] |passed|failed" | head -6'
in_shell default 'cd vb && VITE_NORESTORE=1 bun run test 2>&1 | grep -E "AssertionError|Tests " | head -4'

echo "=== control: @playwright/test 1.66.1, npm's latest, against nixpkgs' 1.64.1 browsers"
in_shell default 'cd pw && sed -i.bak "s/\"@playwright\/test\": \"1.64.1\"/\"@playwright\/test\": \"1.66.1\"/" package.json && bun install >/dev/null 2>&1 && bunx playwright --version && bunx playwright test 2>&1 | grep -E "Error:|passed|failed" | head -3'
echo "=== control: playwright 1.66.1 under Vitest's provider, against nixpkgs' 1.64.1 browsers"
in_shell default 'cd vb && sed -i.bak "s/\"playwright\": \"1.64.1\"/\"playwright\": \"1.66.1\"/" package.json && bun install >/dev/null 2>&1 && node_modules/.bin/playwright --version && bun run test 2>&1 | grep -E "Error:|Tests " | head -3'

rm -rf "$work"
