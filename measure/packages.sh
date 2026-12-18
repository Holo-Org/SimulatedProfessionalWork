#!/usr/bin/env bash
# What nixpkgs, at the revision EpiTrello's flake.lock pins, and npm offer for each candidate,
# and which of nixpkgs' outputs cache.nixos.org holds on both systems.
# Usage: bash measure/packages.sh > measure/packages.out 2>&1
set -u
np=github:NixOS/nixpkgs/478c8314389ef60a6286b825d8ab363ab62f73bd
ev() { nix eval --raw "$np#legacyPackages.$1.$2" 2>/dev/null; }

echo "=== nixpkgs $np"
for a in playwright-driver.version playwright-test.version nodejs-slim.version bun.version; do
	echo "$a = $(ev aarch64-darwin "$a")"
done

echo "=== outputs, and whether cache.nixos.org holds them"
for s in aarch64-darwin x86_64-linux; do
	for a in playwright-test playwright-driver.browsers playwright-driver.browsers-chromium \
		playwright-driver.components.chromium playwright-driver.components.chromium-headless-shell \
		playwright-driver.components.firefox playwright-driver.components.webkit; do
		p=$(ev "$s" "$a.outPath")
		info=$(curl -sf "https://cache.nixos.org/$(basename "$p" | cut -c1-32).narinfo")
		if [ -n "$info" ]; then
			echo "$s $a: cached, download $(grep FileSize <<<"$info" | cut -d' ' -f2) B, unpacked $(grep NarSize <<<"$info" | cut -d' ' -f2) B ($p)"
		else
			echo "$s $a: not cached ($p)"
		fi
	done
done

echo "=== closure of the headless shell, unpacked"
for s in aarch64-darwin x86_64-linux; do
	nix path-info --store https://cache.nixos.org -Sh "$(ev "$s" playwright-driver.components.chromium-headless-shell.outPath)" 2>/dev/null
done

echo "=== npm dist-tags"
for p in @playwright/test playwright vitest @vitest/browser-playwright; do
	echo "$p: $(curl -s "https://registry.npmjs.org/$p" | jq -c '."dist-tags" | {latest, beta, next}')"
done
echo "@vitest/browser-playwright@5.1.2 peers: $(curl -s https://registry.npmjs.org/@vitest/browser-playwright/5.1.2 | jq -c .peerDependencies)"

echo "=== browser revisions each playwright-core expects (packages/playwright-core/browsers.json)"
for v in 1.64.1 1.65.0 1.66.1; do
	echo "$v: $(curl -sL "https://raw.githubusercontent.com/microsoft/playwright/v$v/packages/playwright-core/browsers.json" | jq -c '[.browsers[] | select(.name | test("chromium")) | "\(.name)-\(.revision) (\(.browserVersion))"]')"
done
