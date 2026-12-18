#!/usr/bin/env bash
# Fetches each package's registry metadata into sources/npm/, unpacks the Solid
# adapters' tarballs into a temporary directory and lists what they import from Solid.
# Run from the tree's root: bash measure/adapters.sh > measure/adapters.out
set -euo pipefail
pkgs=(
  @dnd-kit/solid@0.5.4 @dnd-kit/solid@0.6.0-beta-20261217155418 @dnd-kit/dom@0.5.4
  @dnd-kit/state@0.5.4 @thisbeyond/solid-dnd@0.7.5 solid-sortablejs@2.1.8
  @neodrag/solid@2.3.1 solid-dnd-directive@0.2.0 @atlaskit/pragmatic-drag-and-drop@4.0.1
  sortablejs@1.15.7
)
tmp=$(mktemp -d)
for p in "${pkgs[@]}"; do
  name=${p%@*}; version=${p##*@}
  file=sources/npm/$(echo "$name" | tr / _ | tr -d @)@$version.json
  curl -fsS "https://registry.npmjs.org/${name/\//%2F}/$version" > "$file"
done
for name in @dnd-kit/dom @dnd-kit/solid; do
  curl -fsS "https://registry.npmjs.org/${name/\//%2F}" | jq '{name, "dist-tags", time: (.time | with_entries(select(.key | test("^0\\.(5|6)\\.")) ))}' \
    > "sources/npm/$(echo "$name" | tr / _ | tr -d @).times.json"
done
for p in @dnd-kit/solid@0.5.4 @thisbeyond/solid-dnd@0.7.5 solid-sortablejs@2.1.8 @neodrag/solid@2.3.1 solid-dnd-directive@0.2.0; do
  name=${p%@*}; version=${p##*@}
  url=$(jq -r .dist.tarball "sources/npm/$(echo "$name" | tr / _ | tr -d @)@$version.json")
  d=$tmp/$(echo "$name" | tr / _ | tr -d @); mkdir -p "$d"
  curl -fsS "$url" | tar -xz -C "$d"
  echo "== $p (peer: $(jq -c '.peerDependencies // {}' "sources/npm/$(echo "$name" | tr / _ | tr -d @)@$version.json"))"
  grep -rhoE "from ['\"]solid-js[^'\"]*['\"]|import \{[^}]*\} from ['\"]solid-js[^'\"]*['\"]" "$d" --include='*.js' --include='*.jsx' --include='*.mjs' | sort -u
  if [ "$name" = @neodrag/solid ]; then
    echo "-- its createEffect calls, and whether its README or types mention drop targets, sorting or the keyboard:"
    grep -n "createEffect(" "$d"/package/dist/index.js
    grep -ciE 'drop|sort|keyboard' "$d"/package/README.md "$d"/package/dist/index.d.ts || true
  fi
done
rm -rf "$tmp"
