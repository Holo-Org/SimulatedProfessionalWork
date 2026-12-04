# Should EpiTrello's web component tests stay on Vitest or move to `bun test`?

Research date: 2026-12-04.

## Verdict

**Keep Vitest for `web/` and `bun test` for `server/`. Get "one coverage report" by merging their `lcov` files, not by unifying the runners.**

`bun test` can run Solid 2 component tests: I got `@solidjs/testing-library` 1.0.0-rc.2 rendering, clicking and asserting under Bun 1.4.4, using a 12-line Bun plugin around the public `transform()` of `@solidjs/compiler`, happy-dom, and the `--conditions browser` flag. But nothing official documents it for Solid 2. Solid's own testing guide, template and Vite plugin only cover Vitest, and the setup that works under Bun is a bespoke one, with real gaps:

- Coverage line numbers are not mapped back to the `.tsx` source.
- The Vite plugin's asset and CSS-module transforms do not exist under Bun.
- Bun's built-in `environment` option did not take effect in my tests.

On the other side, both runners emit `lcov`, and `lcov -a` merged a Vitest file and a Bun file into one report in my sandbox. The only prerequisite is that the `SF:` paths be made workspace-relative first. A real gain from moving would be speed, and it is small here: about 0.26 s against 0.82 s wall time for two tiny test files. Unifying would cost more in maintenance than it saves. Revisit only if Solid ships an official Bun recipe, or if the Node requirement of the Vite toolchain becomes a CI problem.

Everything marked "(experiment)" below comes from my own runs in a throwaway sandbox outside the repository (Bun 1.4.4 and Node v24.22.3, from the `ci` devShell of `nix/flake.nix`), with copies of the web package's files.

## 1. Can `bun test` run Solid 2 component tests?

**Short answer: yes, with a hand-written plugin; no official Solid 2 recipe exists.**

### How Solid's JSX is compiled today (under Vitest)

- `@solidjs/vite-plugin` 3.0.1 compiles JSX with the native compiler `@solidjs/compiler` by default. `compiler: "babel"` switches to `@solidjs/babel-plugin`, which is not installed with the plugin. Source: `epitrello/web/node_modules/@solidjs/vite-plugin/README.md`, section `options.compiler`.
- In test mode the plugin passes `generate: "dom"` and `hydratable: false` to the compiler, and adds the `browser` export condition. Source: `epitrello/web/node_modules/@solidjs/vite-plugin/dist/esm/index.mjs`, functions `getSolidOptions` (around line 3914) and the `resolve.conditions` block (around line 4620).
- The plugin's README says that under Vitest it "already injects the necessary configuration", that `solid-js`, `@solidjs/web` and their consumers are inlined, and that the `environment` must be set to `jsdom` or `happy-dom` by the user. Source: same README, section "Testing".

### Is there an official or documented Bun recipe for Solid 2?

- **Not found in primary sources.** Solid's testing guide (https://docs.solidjs.com/guides/testing) recommends Vitest throughout, with jsdom, and names happy-dom only as an alternative. It does not mention Bun or Jest, and says nothing on coverage or other runners. It is written for Solid 2.0 (it uses `flush()` and `@solidjs/web`).
- The `solid-v2/basic` template uses `"test": "vitest"` with `vitest ^5.0.0`, `jsdom ^31.0.0`, `@solidjs/testing-library ^1.0.0-rc.2` and `@testing-library/jest-dom ^7.0.0`. Source: https://github.com/solidjs/templates/blob/main/solid-v2/basic/package.json (read through the GitHub API).
- `@solidjs/testing-library`'s README only mentions Jest (via `solid-jest`) and Vitest/Vite. Source: `epitrello/web/node_modules/@solidjs/testing-library/README.md`.
- A code search of `solidjs/solid` for "bun test" returned nothing (`gh search code --repo solidjs/solid "bun test"`).
- `@solidjs/compiler`'s README says: "Integrations call `transform()` once per source module; this package is not a Vite, Rollup, or Babel plugin by itself." It documents `transform()` and `transformAsync()` as the supported public contract, and warns that Solid 2.0 versions should be pinned exactly. Source: `epitrello/node_modules/.bun/@solidjs+compiler@2.0.3/node_modules/@solidjs/compiler/README.md`. That is the hook a Bun plugin would use.
- A web search found only community Bun plugins for Solid (`bun-plugin-solid`, `@dschz/bun-plugin-solid`), described as Babel-based. Neither was shown to target Solid 2. I did not evaluate them.

### What Bun offers that makes it possible

- **Runtime plugins and preload.** `import { plugin } from "bun"` registers a plugin with `onLoad`; the callback "can return a new `contents` string for the module as well as a new `loader`", and loaders include `tsx`. Source: https://bun.com/docs/runtime/plugins. Preload scripts go under `[test]` in `bunfig.toml` (`preload = [...]`). Sources: https://bun.com/docs/test/configuration and https://bun.com/docs/runtime/bunfig.
- **DOM.** Bun documents two routes: a built-in `[test] environment = "happy-dom" | "jsdom"`, and a preload that calls `GlobalRegistrator.register()` from `@happy-dom/global-registrator`. Sources: https://bun.com/docs/test/dom and https://bun.com/docs/guides/test/happy-dom. Bun's pages show only React Testing Library, not Solid.
- **Export conditions.** `bun test --conditions <val>` exists (`bun test --help`, Bun 1.4.4). I found no `conditions` key in the `bunfig.toml` reference (https://bun.com/docs/runtime/bunfig).

### What I actually ran (experiment)

A preload file registered this plugin, and `setup.ts` imported it:

```ts
build.onLoad({ filter: /\.tsx$/ }, ({ path }) => {
  const out = transform(readFileSync(path, "utf8"), { filename: path, generate: "dom", dev: true });
  return { contents: out.code, loader: "tsx" };
});
```

With `GlobalRegistrator.register()` (happy-dom 21.0.4) and `jest-dom` matchers added through `expect.extend`:

- **Without `--conditions browser`: fails.** `solid-js` and `@solidjs/web` resolve to `dist/server.js` through their `node` export condition (see the `exports` map in `node_modules/@solidjs/web/package.json`), and `render` throws "Client-only API called on the server side".
- **With `bun test --conditions browser`: passes**, for the repo's own `Home.test.tsx` (copied to the sandbox) and for a new Counter test that clicks a button, calls `flush()` and asserts `toHaveTextContent("Clicks: 1")`. The `flush()` call is what Solid's guide prescribes after events.
- **`--conditions browser,development` (comma form) failed.** It resolved the server build again. Two separate flags (`--conditions browser --conditions development`) passed.
- **A top-level `conditions = ["browser"]` in `bunfig.toml` had no effect.** So the flag must live in the `package.json` script (`bun test --conditions browser`).
- **TypeScript syntax in `.tsx`** was fine: Bun's `tsx` loader strips it after the Solid transform.
- **Built-in `environment` did not work in my tests.** `[test] environment = "jsdom"` in `bunfig.toml`, `--environment=jsdom`, `--environment=happy-dom` and a `// @vitest-environment jsdom` file comment each left `document` undefined (Bun 1.4.4), although https://bun.com/docs/test/dom documents them. **Not established** why (documentation ahead of 1.4.4, a mistake in my set-up, or a bug). The preload route with `@happy-dom/global-registrator` is the one that worked. I confirmed it with `navigator.userAgent` reporting `HappyDOM/21.0.4`.
- **jsdom under Bun was not properly tested.** The repo's tests currently run on jsdom 31 under Vitest, so a move would also swap the DOM implementation. **Not established**: whether jsdom works under `bun test` with Solid 2, or whether any current or future test depends on a jsdom-specific behaviour. Bun's own docs warn that jsdom objects belong to another realm under `--isolate`, so checks such as `instanceof Array` can fail (https://bun.com/docs/test/dom).
- **`import … from "vitest"` in a test file did not fail under Bun**: the repo's `Home.test.tsx` passed unchanged in the combined run. I did not find this documented, so I would not rely on it.

### What a Bun setup would lose compared with `@solidjs/vite-plugin`

These are read from the plugin's source (`dist/esm/index.mjs`) and README, not from a Bun test:

- Asset URLs in JSX (`transformAssetUrls`) and CSS-module class inlining (`cssModuleClasses`). Neither exists in a hand-written Bun plugin. Components importing images or `*.module.css` would need extra Bun loaders or mocks. **Not established** for EpiTrello's actual imports.
- The plugin's `server.deps.inline` handling and `browser`/`development` conditions are set for you in Vitest. In Bun they are command-line flags you keep in sync.
- The test posture is the same code path as the production build only partially: the Vite build runs `vite build` with Rolldown; Bun would compile through a different pipeline, so a Vite-only break (alias, plugin, import query) would not show up in tests. That is a general consequence, not something I measured.

## 2. Coverage

| | Vitest 5.1 | `bun test` 1.4.4 |
|---|---|---|
| Report formats | Provider `v8` (default) or `istanbul`; reporters include `text`, `html`, `lcov`; I produced `text`, `lcov` and `cobertura` in a run (experiment) | `text` and `lcov` only; `--coverage-reporter=<val>` "text and/or lcov" per `bun test --help` and https://bun.com/docs/test/code-coverage |
| Thresholds | `coverage.thresholds`: `lines`, `functions`, `branches`, `statements`, `perFile`, per-glob, `autoUpdate` | `coverageThreshold` as a number or `{ lines, functions }`; `statements` accepted but not enforced |
| Threshold enforcement | Fails the run | Exit code 1, but outside `--parallel` the check only runs when the `text` reporter is enabled; with `lcov` alone the run exits 0 regardless |
| Unloaded files | Included only when `coverage.include` is set | "Coverage only tracks files that are loaded" (same page) |
| Output folder | `coverage.reportsDirectory`, default `./coverage` | `coverageDir`, default `coverage` |

Sources: Vitest https://vitest.dev/guide/coverage and https://vitest.dev/config/coverage; Bun https://bun.com/docs/test/code-coverage and https://bun.com/docs/test/configuration. Note that the Vitest config page links to Istanbul's reporter list instead of naming `cobertura`; my own run is the evidence that it works. Requests for more Bun reporters are open: oven-sh/bun #24076 "Support cobertura coverage reporter" (opened 2025-10-25) and #47168 "bun test: add `json-summary` and `json` coverage reporters" (opened 2026-10-28), both open at the time of research (`gh api repos/oven-sh/bun/issues/<n>`).

Findings from my Bun coverage runs (experiment):

- **Line numbers refer to compiled output, not source.** The sandbox `Counter.tsx` has 6 lines but its `lcov` record lists lines up to 19. Appending an inline `sourceMappingURL` data URL to the plugin's output did not change that. So Bun's percentages are computed on the compiled code, and "uncovered line" lists would not match the editor. Whether Bun can be given a source map from an `onLoad` plugin is **not established**; the Bun docs I read do not say.
- Preload files (`setup.ts`, `happydom.ts`, the plugin) appear in the report as files. `coveragePathIgnorePatterns` and `coverageSkipTestFiles` exist to filter them (https://bun.com/docs/test/configuration).
- Vitest's v8 report mapped to source lines correctly in the equivalent run, and also listed uncovered files because I set `coverage.include`.

### Can two runners' reports be merged into one?

- **Vitest's own merge does not help.** `--merge-reports` combines Vitest blob reports for sharded runs (https://vitest.dev/guide/reporters). The page does not say whether coverage is merged, and it describes only Vitest blobs, so it cannot take Bun's output (**not established** for coverage).
- **`lcov` tracefiles can be merged with the `lcov` tool.** `lcov -a` / `--add-tracefile` combines tracefiles and sums execution counts for the same file and test name (https://manpages.debian.org/testing/lcov/lcov.1.en.html).
- **Experiment.** Both runners write `SF:` paths relative to their own package directory (`src/Counter.tsx`). I prefixed them (`web/`, `server/`, with `sed`) and ran `lcov --branch-coverage -a m1.info -a m2.info -o merged.info` (lcov 2.4-1). It produced one report: 10 source files, 87.0 % of lines. Without the prefix, files with the same relative path in the two packages would be summed together, which is wrong.
- Whether the GitHub ruleset's coverage rule reads `lcov`, Cobertura or something else is **not established** (not in the context given). Vitest can emit both `lcov` and Cobertura; Bun only `lcov`. If the rule needs Cobertura XML, Bun's side cannot supply it today.
- Thresholds do not combine across runners: each keeps its own, so a "minimum 60 %" on the merged figure has to be computed by a separate step (for example reading the `lcov -a` summary).

## 3. Recommendation and trade-offs

**Recommended: keep Vitest for `web/`, `bun test` for `server/`, and merge `lcov` in CI (prefix the `SF:` paths per package, then `lcov -a`).**

| Criterion | Keep both runners | Move `web/` to `bun test` |
|---|---|---|
| Speed | Vitest ~0.82 s wall for two tiny files, Bun ~0.26 s (experiment, Node v24.22.3). Negligible on current test volume | Faster start-up; matters only with a large suite |
| Fidelity to the Vite build | Same plugin and compiler options as `vite build` (including asset and CSS-module handling) | Different pipeline: a hand-written plugin, `--conditions` flags, happy-dom |
| Maintenance | Official, documented path for Solid 2 (Solid guide and template). Two runners to know | One runner, but you own a bespoke plugin tied to `@solidjs/compiler`'s `transform()` option shape (the README says to pin exact versions) |
| Coverage | Source-mapped, four metrics, per-file thresholds, `lcov` and Cobertura | `lcov`/`text` only, lines and functions, unmapped line numbers |
| Node dependency | Vitest and Vite need Node; the plugin requires Node `>=22.12.0` (`@solidjs/vite-plugin` README "Requirements"). The web build needs Vite anyway, so Node is already required | None for the tests themselves, though `vite build` still needs it |
| DOM | jsdom 31, same as the Solid template | happy-dom (works); jsdom not established |

Things that would change the recommendation:

- Solid or Bun publishing an official Bun recipe for Solid 2.
- A requirement that a single report be Cobertura XML (then keep Vitest's side and convert Bun's `lcov`, or wait for oven-sh/bun #24076).
- Test volume large enough that start-up time dominates CI.

If the project still wants a single runner, the smallest honest route is the experiment above, with these caveats stated in the repository: the plugin, the `--conditions browser --conditions development` flags in the `package.json` script, the happy-dom preload, and the unmapped coverage lines.

## Not established

- Why `[test] environment`, `--environment` and `@vitest-environment` did not define `document` in Bun 1.4.4.
- jsdom under `bun test` with Solid 2.
- Whether an `onLoad` plugin can hand Bun a source map for coverage.
- Whether EpiTrello's own imports (assets, CSS modules, `@solidjs/router`) work through the Bun plugin; only `Home` and a counter were tested.
- What the GitHub coverage ruleset consumes (format, merged or per-package).
- Whether Vitest's `--merge-reports` merges coverage.
