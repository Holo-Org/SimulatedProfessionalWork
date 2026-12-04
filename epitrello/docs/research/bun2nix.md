# Building a Bun workspace into Nix packages from `bun.lock`

Research date: 2026-12-04.

**Verdict.** Use **bun2nix** (`nix-community/bun2nix`, release 2.1.2). It is the only maintained tool I found that turns a Bun text lockfile into Nix fetchers, supports workspaces and drives Bun's isolated installs; nixpkgs has no Bun fetcher or builder of its own. One blocker: **2.1.2 refuses EpiTrello's `bun.lock`** (`lockfileVersion: 2`, written by Bun 1.4.4) with "Unsupported lockfile version: '2'". An open, mergeable pull request (#110) lifts the restriction, and I verified end to end that pinning that PR's commit works: on `aarch64-darwin`, with the Nix sandbox on and no network, Vite 8 under Node 24 built `web/dist/client`, and `bun build --compile` produced a server binary that answered `/health`. I did not test Linux (no builder available), so the Linux result is **not established** beyond evaluation; confidence is high for the darwin result and medium for Linux CI. The cost of this route is a generated, committed `bun.nix` that must be regenerated whenever `bun.lock` changes (a freshness check is shown below), a dependency on an unmerged upstream PR (the maintainers have been quiet since 2026-07-21), and a 1.3 GB build-time dependency cache because every platform's native packages are fetched. A newer, single-author alternative, **bunix**, reads `bun.lock` at evaluation time with no generated file and accepts lockfile versions 1 to 3 already, but it is 5 weeks old, has no releases and no stars, and I did **not** build it, so I cannot recommend it yet.

## Candidates

### bun2nix (nix-community)

- Repository: <https://github.com/nix-community/bun2nix> (MIT, org `nix-community`, not archived). Docs: <https://nix-community.github.io/bun2nix/>.
- Latest release: **2.1.2, published 2026-07-21** (<https://github.com/nix-community/bun2nix/releases/tag/2.1.2>). Previous releases: 2.1.1 (2026-06-29), 2.1.0 (2026-05-10), 2.0.8 (2026-02-12). The last commit on `master` is the 2.1.2 release merge (2026-07-21, `0f2a1f0b`); repository checked via `gh api repos/nix-community/bun2nix/commits`. Four and a half months without a release, with several open PRs (#101, #102, #103, #108, #110 among them), is a maintenance risk.
- Reads the **text** lockfile `bun.lock` (JSONC parsed with `jsonc_parser`): <https://github.com/nix-community/bun2nix/blob/2.1.2/programs/bun2nix/src/lockfile.rs>. The README says "Bun (v1.2+) package lock files": <https://github.com/nix-community/bun2nix/blob/2.1.2/README.md>. I did not look for `bun.lockb` support; it is not needed here.
- **Lockfile version gate**: `if lockfile.lockfile_version != 1 { return Err(UnsupportedLockfileVersion) }` at <https://github.com/nix-community/bun2nix/blob/2.1.2/programs/bun2nix/src/lib.rs> (line 29). Reproduced locally: `nix run github:nix-community/bun2nix/2.1.2 -- -o bun.nix` on EpiTrello's lock prints `Unsupported lockfile version: '2'`.
- Fix: PR #110 "Accept bun.lock versions 2 and 3" by Mic92, opened 2026-09-21, state open, `mergeable_state: clean`, one comment (2026-10-13) from a user running it who asks the maintainer to look: <https://github.com/nix-community/bun2nix/pull/110>. The head commit is `0456acb1b7394fc14c414b056aa889df5124943a` on `Mic92/bun2nix` branch `lockfile-v2-v3`. The change is a one-line range check (`1..=3`) plus a test; the PR text says versions 2 and 3 do not change the `packages` layout. Pinning that rev as a flake input (`github:Mic92/bun2nix/0456acb1...`) generated a correct `bun.nix` for EpiTrello's lock (701 lines).
- **Workspaces**: supported. The generator emits workspace members as `"@epitrello/web" = copyPathToStore ./web;` (observed in my generated `bun.nix`), and a template exists: <https://github.com/nix-community/bun2nix/tree/2.1.2/templates/workspace>. Known issues: #71 (open since 2026-01-16) says that when a workspace graph has packages with unresolved peer dependencies, `bun install` inside the sandbox goes to the network for manifests and fails; the fix, PR #103 (open, unmerged), synthesises Bun's manifest cache from the lockfile: <https://github.com/nix-community/bun2nix/issues/71>, <https://github.com/nix-community/bun2nix/pull/103>. EpiTrello's current lock did **not** trigger this (see my build below), but adding a peer-heavy package later might.
- **Isolated installs**: the hook defaults to them: "`--linker=isolated --backend=symlink` on `aarch64-darwin` or `--linker=isolated` on other systems" (<https://github.com/nix-community/bun2nix/blob/2.1.2/docs/src/building-packages/hook.md>; same values in <https://github.com/nix-community/bun2nix/blob/2.1.2/nix/mk-derivation/hook.nix>). The log of my build showed `bun install flags: --linker=isolated --ignore-scripts` on Bun 1.4.4. The bun used is `pkgs.bun` of the flake's nixpkgs (nixpkgs-unstable at the locked rev has Bun 1.4.4, checked with `nix eval github:NixOS/nixpkgs/<rev>#bun.version`).
- Interface: `fetchBunDeps { bunNix = ./bun.nix; useFakeNode ? true; overrides ? {}; ... }` builds a Bun-compatible offline install cache from Nix fixed-output `fetchurl`s whose hashes come straight from the lockfile (no prefetch); `bun2nix.hook` is a setup hook that runs `bun install` offline against that cache; `bun2nix.mkDerivation` wraps it for `bun build --compile` binaries: <https://github.com/nix-community/bun2nix/blob/2.1.2/docs/src/building-packages/fetchBunDeps.md>, <https://github.com/nix-community/bun2nix/blob/2.1.2/docs/src/building-packages/hook.md>, <https://github.com/nix-community/bun2nix/blob/2.1.2/docs/src/building-packages/mkDerivation.md>.
- A WASM npm package (`bunx bun2nix`) exists as an alternative generator: <https://github.com/nix-community/bun2nix/blob/2.1.2/docs/src/flake-installation.md>. It shares the Rust code, so I expect the same version gate; not tested.

### nixpkgs itself

- **No Bun fetcher or builder.** In the locked nixpkgs (rev `478c8314389ef60a6286b825d8ab363ab62f73bd`, 2026-12-01) the JavaScript chapter documents `buildNpmPackage`, `pnpm`, Yarn v1 and Berry, and `npmlock2nix`, with no Bun section, and `grep -rIl "fetchBun\|bun2nix\|bunDeps"` over `pkgs/` and `doc/` found nothing. `bun2nix` is also not a nixpkgs attribute (`nix eval` reports "does not provide attribute"). Manual: <https://github.com/NixOS/nixpkgs/blob/478c8314389ef60a6286b825d8ab363ab62f73bd/doc/languages-frameworks/javascript.section.md>.
- Two in-tree packages show what nixpkgs maintainers do instead:
  - `gitlab-duo` uses a **fixed-output derivation** that runs `bun install --cpu="*" --os="*" --frozen-lockfile --ignore-scripts`, copies out the `node_modules` trees, and pins an `outputHash`: <https://github.com/NixOS/nixpkgs/blob/478c8314389ef60a6286b825d8ab363ab62f73bd/pkgs/by-name/gi/gitlab-duo/package.nix>. Needs network at fetch time, and the hash must be recomputed whenever the lock changes (and can drift if the registry or Bun changes). Not tested by me. It is a viable fallback if bun2nix becomes unusable.
  - `ghui` ships a hand-generated `package-lock.json` beside the recipe and uses `buildNpmPackage`, because "upstream ghui is a Bun project and ships only `bun.lock`": <https://github.com/NixOS/nixpkgs/blob/478c8314389ef60a6286b825d8ab363ab62f73bd/pkgs/by-name/gh/ghui/package.nix>. That would mean maintaining a second lockfile; not suitable here.

### bunix (Noosphere-Works)

- <https://github.com/Noosphere-Works/bunix>, MIT, created 2026-10-27, last push 2026-11-17, 0 stars, **0 GitHub releases** (tags `v0.2.0`, `v0.3.0` are mentioned in the README).
- Reads `bun.lock` **at evaluation time** (no generated `bun.nix`, no extra hash): each registry tarball is a `fetchurl` pinned by the lock's `integrity`; the build serves them on 127.0.0.1 and runs `bun install --frozen-lockfile --linker hoisted --ignore-scripts`. It accepts `lockfileVersion` 1, 2 and 3 (`lib/node-modules.nix`, comment "Bun 1.4 writes 2"), supports workspaces via `lib.workspace`, filters optional packages by `os`/`cpu` for the host platform, and does not support git/tarball/file sources or lifecycle scripts: <https://github.com/Noosphere-Works/bunix/blob/5da4c23e252c544d89c87c00097ae375c70d49e8/README.md>.
- It uses the **hoisted** linker, not isolated installs, and needs `__darwinAllowLocalNetworking` for the local registry on darwin (README, "Platforms").
- **Not established**: whether it builds EpiTrello. A trial would have fetched and run an unvetted third-party flake, so it was not run.

I found no other maintained Bun-to-Nix tool: GitHub searches for `bun.lock nix`, `bun2nix alternative` and `bun lockfile nix fetcher` returned only bunix. bun2nix's own docs list only node2nix, yarn2nix and js2nix as alternatives, none of which read `bun.lock` (<https://github.com/nix-community/bun2nix/blob/2.1.2/docs/src/bun2nix.md>).

## Recommended setup (bun2nix, pinned to the PR #110 commit)

All code in this section was built and run by me on `aarch64-darwin` with Lix 2.95.4, Bun 1.4.4 and Node 24.22.3 (nixpkgs rev `478c8314...`), in scratch copies of the workspace (the repository itself was not touched). The Nix sandbox was off by default on this machine (`sandbox = false` in `nix show-config`), so I repeated the builds with `--option sandbox true` and confirmed the sandbox blocks the network (a `curl` to `registry.npmjs.org` failed with "Could not resolve host"). The web build, server build and freshness check all passed under the sandbox.

### Generating `bun.nix`

Keep `bun.nix` beside `bun.lock` (in `epitrello/`), because generated workspace entries are relative to the file (`copyPathToStore ./web`). Regenerate with the pinned generator:

```sh
cd epitrello
nix run github:Mic92/bun2nix/0456acb1b7394fc14c414b056aa889df5124943a -- -o bun.nix
```

(`-l/--lock-file` and `-o/--output-file` are the CLI options: <https://github.com/nix-community/bun2nix/blob/2.1.2/docs/src/using-the-command-line-tool.md>.) The docs recommend a `postinstall` script (`"postinstall": "bun2nix -o bun.nix"`) with the `bun2nix` npm package as a devDependency; I did not adopt it because it adds an npm dependency to the lockfile, and the Nix route above needs no extra package.

### `nix/flake.nix` (shape)

Because the flake lives in `nix/` and is fetched with `git+file://...?dir=nix`, `self.sourceInfo.outPath` is the **whole repository** while `self.outPath` is `<repo>/nix` (checked by evaluating both on Lix 2.95.4). That gives access to `../epitrello` without a path flake:

```nix
{
  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";
    # Fork branch of PR #110 (accepts lockfileVersion 2 and 3). Switch to
    # github:nix-community/bun2nix once the PR is merged and released.
    bun2nix.url = "github:Mic92/bun2nix/0456acb1b7394fc14c414b056aa889df5124943a";
    bun2nix.inputs.nixpkgs.follows = "nixpkgs";
  };

  outputs = { self, nixpkgs, bun2nix, ... }:
    let
      systems = [ "x86_64-linux" "aarch64-linux" "aarch64-darwin" ];
      forAll = f: nixpkgs.lib.genAttrs systems (s:
        f (import nixpkgs { system = s; overlays = [ bun2nix.overlays.default ]; }));
      # `self.outPath` is <repo>/nix; the sources are one level up.
      epitrello = self.sourceInfo.outPath + "/epitrello";
    in {
      packages = forAll (pkgs:
        let
          bunDeps = pkgs.bun2nix.fetchBunDeps { bunNix = epitrello + "/bun.nix"; };
        in {
          # (a) static files from Vite, run under Node
          web = pkgs.stdenv.mkDerivation {
            pname = "epitrello-web";
            version = "0.0.0";
            src = epitrello;
            inherit bunDeps;
            nativeBuildInputs = [ pkgs.bun2nix.hook pkgs.nodejs_24 ];
            dontUseBunBuild = true;   # the hook's default runs `bun build`
            dontUseBunCheck = true;
            buildPhase = ''
              runHook preBuild
              cd web && node node_modules/vite/bin/vite.js build && cd ..
              runHook postBuild
            '';
            installPhase = ''
              runHook preInstall
              mkdir -p $out && cp -r web/dist/client/. $out/
              runHook postInstall
            '';
          };

          # (b) server as a compiled single binary (bundles the Bun runtime)
          server = pkgs.bun2nix.mkDerivation {
            pname = "epitrello-server";
            version = "0.0.0";
            src = epitrello;
            inherit bunDeps;
            module = "server/src/index.ts";
          };
        });

      # Fails CI when bun.nix is stale relative to bun.lock.
      checks = forAll (pkgs: {
        bun-nix-fresh = pkgs.runCommand "bun-nix-fresh" { nativeBuildInputs = [ pkgs.bun2nix ]; } ''
          bun2nix -l ${epitrello}/bun.lock -o generated.nix
          diff -u ${epitrello}/bun.nix generated.nix
          touch $out
        '';
      });
    };
}
```

Observed results:

- `web`: `vite v8.4.1` built the client in about 250 ms, output is `index.html` and `assets/*.js` (59 KB total in the store). The whole `nix build` took about 34 s cold (112 package derivations plus the build). Note that `vite build` also produced `web/dist/server/server.js` (an SSR environment, because `vite.config.ts` passes `solid({ start: true })`); my `installPhase` copies only `dist/client`.
- `server` (compiled): `bun build server/src/index.ts --outfile epitrello-server --compile --minify --sourcemap --bytecode` (the `mkDerivation` defaults, <https://github.com/nix-community/bun2nix/blob/2.1.2/docs/src/building-packages/mkDerivation.md>) bundled 787 modules; the store path is 126 MB. `PORT=39871 .../bin/epitrello-server` listened and `GET /health` returned `{"status":"ok"}`. (`mkDerivation` also sets `dontFixup` so the default strip does not corrupt the compiled binary: <https://github.com/nix-community/bun2nix/blob/2.1.2/nix/mk-derivation.nix>.)
- The `bun-nix-fresh` check passed (exit 0) for an up-to-date `bun.nix`; I did not demonstrate it failing on a stale file.
- Evaluation succeeded for `packages.x86_64-linux.{web,server}` and `packages.aarch64-linux.server` (only `drvPath`, not built).

### Running the server without compiling (`bun src/index.ts`)

I also tested the "Bun interprets the source" shape on darwin. It worked (`GET /health` returned `{"status":"ok"}` after the build directory had gone), but the closure is **443 MB** because the root install carries every workspace's dev dependencies (vite, vitest, jsdom, TypeScript native packages, and so on):

```nix
server-src = pkgs.stdenv.mkDerivation {
  pname = "epitrello-server-src";
  version = "0.0.0";
  src = epitrello;
  inherit bunDeps;
  nativeBuildInputs = [ pkgs.bun2nix.hook pkgs.makeWrapper ];
  dontUseBunBuild = true;
  dontUseBunCheck = true;
  dontFixup = true;
  buildPhase = "true";
  installPhase = ''
    mkdir -p $out/lib/epitrello $out/bin
    cp -a package.json bun.lock node_modules server $out/lib/epitrello/
    makeWrapper ${pkgs.bun}/bin/bun $out/bin/epitrello-server \
      --chdir $out/lib/epitrello/server --add-flags "src/index.ts"
  '';
};
```

Whether `bun install --production --filter server` (or similar flags passed through `bunInstallFlags`) would slim it down offline is **not established**. The compiled binary is the smaller, simpler artefact; use the wrapper only if the NixOS module needs Bun to run source.

### What must be regenerated

- `epitrello/bun.nix`, every time `epitrello/bun.lock` changes (including Renovate or `bun update`). The bun2nix docs warn that the `bun.nix` schema has "no stability guarantees between versions" (<https://github.com/nix-community/bun2nix/blob/master/nix/fetch-bun-deps.nix>, error text `invalidBunNixErr`), so regenerate it also when you bump the bun2nix input.
- The `checks.bun-nix-fresh` derivation above is my addition (not from bun2nix's docs) and turns a forgotten regeneration into a CI failure.
- No hashes to copy by hand: the fixed-output hashes come from the lockfile's `sha512` integrity values (<https://github.com/nix-community/bun2nix/blob/2.1.2/docs/src/building-packages/fetchBunDeps.md>, "Download the package via a fetcher function").

## Pitfalls

- **Lockfile version 2** (Bun 1.4.4): rejected by bun2nix 2.1.2, accepted by the PR #110 commit (see above). Also ensure whoever regenerates `bun.nix` uses the pinned generator, never `bunx bun2nix` from npm (same gate, not tested).
- **Native optional packages.** The lock lists every platform's variants as optional dependencies with `os`/`cpu` (and `libc`) fields: 16 `@rolldown/binding-*` (android, darwin, freebsd, linux gnu/musl, win32, wasm32 and others), 11 `lightningcss-*`, and 20 `@typescript/typescript-*` for TypeScript 7.0.2 (`epitrello/bun.lock`). bun2nix does **not** filter them: it emitted all of them into `bun.nix` (72 lines mention `binding-` or `@typescript/`), so Nix downloads every platform's binaries and the generated cache (`bun-cache`) is **1.3 GB** in the store. It is only a build-time input (the output paths I built are 59 KB for the web and 126 MB for the compiled server), but it makes cold CI and first local builds slower. Bun then installs only the packages matching the host's `os`/`cpu`: on darwin the build found `@rolldown/binding-darwin-arm64` and Vite ran. Linux (glibc detection for `@rolldown/binding-linux-x64-gnu` inside the Nix sandbox with a nixpkgs Bun) is **not established**.
- **Sandbox network.** Everything must come from the fixed-output fetches; the offline `bun install` passed with no network under the sandbox (darwin). Known risk: peer-dependency manifests (#71, fix in #103 unmerged). If a future dependency triggers it the symptom is `ConnectionRefused downloading package manifest`. The hook does not pass `--frozen-lockfile` (observed flags: `--linker=isolated --ignore-scripts`), so a `package.json`/`bun.lock` drift is not caught at that step (PR #102 would add a fail-fast, unmerged), which is another reason to keep a CI step such as `bun install --frozen-lockfile`.
- **Darwin vs Linux.**
  - The hook passes `--backend=symlink` only on darwin (Bun's default `clonefile` failed under the store's permissions per the docs: <https://github.com/nix-community/bun2nix/blob/2.1.2/docs/src/building-packages/hook.md>); on Linux Bun uses its default backend. PR #96 reports `EPERM ... failed to link package` with that default on Docker-executor CI runners (GitLab.com SaaS), not on plain VMs: <https://github.com/nix-community/bun2nix/pull/96>. GitHub Actions with a Nix installer is a different environment, so I cannot say whether it is affected: **not established**.
  - The sandbox was off by default locally (`sandbox = false`), so a local build without `--option sandbox true` can hide network use that fails in CI; always check with the option.
  - Linux builds of `web` and `server` were evaluated, not built.
- **Node versus the fake Node.** By default `fetchBunDeps` patches Node shebangs in dependencies to run under Bun (`useFakeNode = true`; set it to `false` to use real Node: <https://github.com/nix-community/bun2nix/blob/2.1.2/docs/src/building-packages/fetchBunDeps.md>). In my build I called `node node_modules/vite/bin/vite.js build` explicitly, with `pkgs.nodejs_24` in `nativeBuildInputs`, and it worked with both settings. I did not test invoking `vite` through `.bin/vite` or `bun run build`, where the shebang patching could choose Bun instead of Node (**not established**).
- **Isolated install layout.** `web/node_modules/vite` and `web/node_modules/.bin` exist under the isolated layout, which is what my build used (`node_modules/.bun/<pkg>@<version>/` plus per-workspace symlinks). Tools that expect a hoisted tree may break; bun2nix documents `bunInstallFlags = [ "--linker=hoisted" ]` as the escape hatch (hook docs above); I did not need it.
- **Source filtering.** `src = self.sourceInfo.outPath + "/epitrello"` is the unfiltered directory, so any file change under `epitrello/` (tests, `biome.json`) rebuilds the packages. I did not test filtering with `lib.cleanSourceWith` or `lib.fileset` on that string path (**not established**).
- **Project-side risk.** Depending on a fork's commit for lockfile v2 means one more input to move when #110 merges, or to replace if the PR stalls. Fallbacks, both untested here: the nixpkgs fixed-output pattern from `gitlab-duo` (`bun install --cpu="*" --os="*"`, one hash per lock change), or bunix (evaluation-time, no generated file, hoisted linker, very young).
