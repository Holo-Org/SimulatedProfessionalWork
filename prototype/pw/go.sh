#!/usr/bin/env bash
# Runs a Playwright script from this folder with nixpkgs' Playwright and Chromium,
# against the prototype's Vite server on 127.0.0.1:64417:
#   bun install && bunx vite --host 127.0.0.1 --port 64417 &
#   bash pw/go.sh run.cjs
D=$(cd "$(dirname "$0")" && pwd)
nix shell nixpkgs#playwright-test nixpkgs#playwright-driver.browsers nixpkgs#nodejs -c bash -c '
P=$(dirname $(dirname $(readlink -f $(which playwright))))
export NODE_PATH=$P/lib/node_modules
export PLAYWRIGHT_BROWSERS_PATH=$(nix eval --raw nixpkgs#playwright-driver.browsers 2>/dev/null)
export PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=true
cd '"$D"' && node '"$1"'' 2>&1 | grep -v -e '^fetching' -e '^copying'
