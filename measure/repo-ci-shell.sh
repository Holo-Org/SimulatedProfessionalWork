#!/usr/bin/env bash
# Runs both prototypes in EpiTrello's own `ci` devShell, entered through jj's git store as the
# root AGENTS.md says, with nothing added but nixpkgs' headless shell on PLAYWRIGHT_BROWSERS_PATH.
# Usage: bash measure/repo-ci-shell.sh <a checkout of main> > measure/repo-ci-shell.out 2>&1
set -u
here=$(cd "$(dirname "$0")/.." && pwd)
repo=$1
work=$(mktemp -d)
cp -R "$here/prototype/." "$work/"
browsers=$(nix build --no-link --print-out-paths --impure --expr '
  (builtins.getFlake "github:NixOS/nixpkgs/478c8314389ef60a6286b825d8ab363ab62f73bd")
  .legacyPackages.${builtins.currentSystem}.playwright-driver.browsers.override {
    withChromium = false; withFirefox = false; withWebkit = false; withFfmpeg = false;
  }' 2>/dev/null)
cd "$repo"
rev=$(jj log -r @ --no-graph -T commit_id)
echo "checkout at $(jj log -r @- --no-graph -T 'commit_id.short() ++ " " ++ description.first_line()')"
echo "browsers: $browsers"
nix develop "git+file://$(jj git root)?ref=refs/jj/keep/${rev}&rev=${rev}#ci" -c \
	env PLAYWRIGHT_BROWSERS_PATH="$browsers" PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=true bash -c "
	echo \"bun \$(bun --version), node \$(node --version) from \$(dirname \$(which node))\"
	cd '$work/pw' && bun install --frozen-lockfile >/dev/null && bunx playwright test 2>&1 | grep -E '✓|✘|passed|failed'
	cd '$work/vb' && bun install --frozen-lockfile >/dev/null && bun run test 2>&1 | grep -E 'Tests '
" 2>&1 | grep -v -e '^fetching' -e '^copying' -e '^building'
rm -rf "$work"
