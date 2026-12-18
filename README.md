# Which runs EpiTrello's browser tests through Nix: Playwright Test or Vitest's browser mode?

Research date: 2026-12-18. For EpiTrello's
[Which runs EpiTrello's browser tests through Nix: Playwright or Vitest's browser mode?](https://github.com/Holo-Org/SimulatedProfessionalWork/issues/108).

## Verdict

**Playwright Test, with `@playwright/test` pinned exactly to nixpkgs' `playwright-driver`, and
nixpkgs' Chromium headless shell on `PLAYWRIGHT_BROWSERS_PATH` in the `ci` devShell.** Vitest with
jsdom stays the runner of the web app's component tests.

Both candidates dragged a card to another list in a real Chromium, through EpiTrello's own `ci`
devShell on this Mac, and both failed when the board was broken. Through Nix they are the same:
Vitest's provider drives the same npm `playwright` package, which needs the same browsers at the same
version. What separates them is what a test drives:

- Playwright Test loads the web app at a URL, in a page of its own. A test can sign in, drag a
  card, load the board again and find the card where it was dropped, as
  [#86](https://github.com/Holo-Org/SimulatedProfessionalWork/issues/86) asks, and it screenshots
  the page a user sees.
- Vitest's browser mode mounts a component in the iframe of its own test page. The server is not
  there unless a test brings it, and its page screenshot is of that iframe: "Make a screenshot of
  the test iframe or a specific element" (`sources/vitest-5.1.2/browser-context.d.ts`, line 942).

So the user guide's screenshots ([#55](https://github.com/Holo-Org/SimulatedProfessionalWork/issues/55))
can come from the same Playwright tests that check dragging.

## Sources

Everything cited is archived under `sources/`, at the versions in `sources/COMMITS`:

- `sources/nixpkgs/`: nixpkgs' Playwright package (`pkgs/development/web/playwright/`) and
  `makeFontsConf`, at the revision EpiTrello's `flake.lock` pins (MIT, `COPYING`).
- `sources/playwright-core-1.64.1/`: the npm package's `browsers.json`, and the lines of
  `lib/coreBundle.js` that validate a browser's host (Apache 2.0).
- `sources/vitest-5.1.2/`: the types of `@vitest/browser`'s context and of
  `@vitest/browser-playwright`, the provider's `package.json`, and the lines of `vitest` that set
  the default viewport (MIT).
- `sources/jj-vet/action.yml`: the GitHub Action EpiTrello's CI runs (MIT).

`measure/packages.sh` read nixpkgs, cache.nixos.org and npm into `measure/packages.out`.
`measure/run.sh` ran both prototypes in each of the prototype flake's shells, with two controls,
into `measure/run.out`, and kept their screenshots in `measure/screenshots/`.
`measure/repo-ci-shell.sh` ran them in EpiTrello's own `ci` devShell, into
`measure/repo-ci-shell.out`.

## The browsers come from nixpkgs, on both systems

At the flake's nixpkgs, `playwright-driver` and `playwright-test` are 1.64.1
(`measure/packages.out`). Their browsers are Playwright's own builds: `fetchzip` from
`cdn.playwright.dev`, at the revisions in nixpkgs' `browsers.json`, Chromium 156.0.8078.4 as revision
1248 (`sources/nixpkgs/browser-downloads.nix`, `browsers.json`). On Linux, `autoPatchelfHook` links
them against nixpkgs' libraries (`chromium.nix`, `chromium-headless-shell.nix`); on aarch64-darwin
the zip is used as it is.

cache.nixos.org, which Hydra fills, holds Chromium, its headless shell, Firefox and WebKit at this
revision for both aarch64-darwin and x86_64-linux (`measure/packages.out`). The headless shell is a
download of 94 MB on aarch64-darwin and 88 MB on x86_64-linux, 430 MB unpacked with its Linux
closure.

`playwright-driver.browsers` holds every browser. `playwright-driver.browsers-chromium` holds
Chromium without its headless shell (`driver.nix`), and a headless run launches the headless
shell, so it fails (`measure/run.out`, shell `.#browsers-chromium`):

```
Error: browserType.launch: Executable doesn't exist at /nix/store/…-playwright-browsers/chromium_headless_shell-1248/chrome-headless-shell-mac-arm64/chrome-headless-shell
```

`playwright-driver.browsers.override` with every browser off but `withChromiumHeadlessShell` gives a
link farm holding the headless shell alone, and both candidates pass with it (shell `.#default`).
That link farm is not in the cache, but it only links to the cached shell, and was built locally in
a moment.

## The npm version must match nixpkgs' driver

npm's latest Playwright is 1.66.1, two releases ahead of nixpkgs (`measure/packages.out`). Each
`playwright-core` looks for its own browser revisions: 1.64.1 for revision 1248, 1.65.0 for 1254,
1.66.1 for 1260. Installed at 1.66.1, both candidates fail in the same way (`measure/run.out`):

```
Error: browserType.launch: Executable doesn't exist at /nix/store/…-playwright-browsers/chromium_headless_shell-1260/chrome-headless-shell-mac-arm64/chrome-headless-shell
```

For Playwright Test the npm package is `@playwright/test`; for Vitest it is `playwright`, which
`@vitest/browser-playwright` 5.1.2 takes as a peer at any version (`"playwright": "*"`,
`sources/vitest-5.1.2/browser-playwright-package.json`). Either way the project pins it exactly, and
an update of `flake.lock` that moves `playwright-driver` must move it in the same change.

## What was run

`prototype/` holds the board of the dnd-kit prototype
([research](https://github.com/Holo-Org/SimulatedProfessionalWork/tree/research/dnd-kit-on-solid-2)),
wrapped in a `Board` component: Solid 2.0.4, `@solidjs/vite-plugin` 3.0.1 and `@dnd-kit/dom` 0.5.4.
Its flake is EpiTrello's `ci` devShell, on the same nixpkgs, with nixpkgs' browsers on
`PLAYWRIGHT_BROWSERS_PATH`.

- `prototype/pw/`: Playwright Test 1.64.1. Its `webServer` starts Vite, and `tests/drag.spec.ts`
  drags card A1 by mouse onto the top of card B2, in 15 steps.
- `prototype/vb/`: Vitest 5.1.2 in browser mode, with `@vitest/browser-playwright` 5.1.2 and
  `playwright` 1.64.1. `src/board.browser.test.tsx` mounts `Board` with `@solidjs/testing-library`
  and drags with `userEvent.dragAndDrop`, which calls Playwright's `frame.dragAndDrop`, with
  `steps: 15`.

Each test checks that the store printed on the page and the cards in the DOM both read
`{ l1: [A2, A3], l2: [B1, A1, B2], l3: [C1, C2, C3] }`, then takes a screenshot of the page and one
of the list.

| Run | Playwright Test | Vitest browser mode |
| --- | --- | --- |
| Prototype shell, headless shell alone (`.#default`) | Passes | Passes |
| Prototype shell, Chromium and headless shell | Passes | Passes |
| Prototype shell, nixpkgs' `browsers-chromium` | Fails: no headless shell | Fails: no headless shell |
| EpiTrello's `ci` devShell at `main` f6c00ce8, plus the headless shell | Passes | Passes |
| The board leaves the dragged card where dnd-kit put it | Fails: A1 twice in the DOM | Fails: DOM and store differ |
| npm Playwright 1.66.1 | Fails: no revision 1260 | Fails: no revision 1260 |

The broken board is the research's `?norestore`: without putting the element back before writing
the store, the DOM holds the dragged card twice. Both tests catch it. With a single `mousemove`
(Playwright's default `steps: 1`) the drag still landed under Vitest, since one move passes
dnd-kit's 5 px activation distance, so that is no control. Playwright Test reported runs of 1.3 to 3.1 s, its web server's start
included.

Playwright validates a browser's libraries on Linux and Windows only, and writes a
`DEPENDENCIES_VALIDATED` marker into the browser's directory
(`sources/playwright-core-1.64.1/coreBundle-host-validation.js`), which is read-only in the store.
On this Mac the run passed without `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS`; the prototype sets
it for Linux.

## How it runs in CI

EpiTrello's CI runs `renman-ymd/jj-vet@v2` on `ubuntu-24.04`. The action installs Nix with
`cachix/install-nix-action` when the policy names a devShell, then runs the `ci` stage in it
(`sources/jj-vet/action.yml`). So the change is the same for either candidate:

- the `ci` devShell gains `PLAYWRIGHT_BROWSERS_PATH`, pointing at the headless shell's link farm, and
  `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS`;
- a check in the `ci` stage of `jj-vet.toml` runs the browser tests.

The runner fetches the x86_64-linux headless shell from cache.nixos.org on each run, since it
installs Nix afresh: 88 MB, plus whichever of its libraries the rest of the shell does not already
bring. Nothing is built but the link farm, so no Linux builder is needed, on the runner or on this
Mac.

## Screenshots for the user guide

Both take an element's screenshot with `locator.screenshot`, and their screenshots of the "Doing"
list look alike (`measure/screenshots/*-list.png`). Their page screenshots differ
(`measure/screenshots/*-board.png`): Playwright Test's is the page at its project's viewport, 1280
by 720 for "Desktop Chrome"; Vitest's is the test iframe with the mounted component, 382 by 896
here, in the viewport Vitest sets to 414 by 896 when the configuration gives none
(`sources/vitest-5.1.2/default-viewport.js`). A guide page showing a signed-in board needs the server's data, which Playwright Test gets
by starting the server in its `webServer` list and Vitest only if a test starts the server itself.

## The two compared

| | Playwright Test | Vitest browser mode |
| --- | --- | --- |
| Browsers through Nix | nixpkgs' headless shell, npm pinned to the driver | The same |
| Runs on this Mac in the `ci` shell | Yes | Yes |
| What a test drives | The web app and its server, from a URL | One component, in Vitest's iframe |
| #86's "still there once the board is loaded again" | A reload in the test | Needs the server in the test, or a mock |
| Guide screenshots | Whole pages at desktop size | The iframe, or elements |
| Runners in the workspace | A third, beside Vitest and `bun test` | Vitest gains a second project beside jsdom |
| Coverage | None by default | Vitest's v8 coverage, merged with jsdom's |

Vitest's browser mode is the lighter addition, and would count the drag module in coverage. It is
the better fit for a component that only needs layout, but EpiTrello's browser tests are the moves
that #86 and [#88](https://github.com/Holo-Org/SimulatedProfessionalWork/issues/88) define by what
the server keeps, and the guide's screenshots are of the whole web app.

## Not verified

- Anything on Linux. x86_64-linux rests on nixpkgs' expressions and on cache.nixos.org holding the
  outputs; no Linux machine or builder ran them.
- Which fonts the Linux headless shell finds. nixpkgs wraps Chromium with a `fontconfig` file whose
  only font directories are the host's (`/usr/share/fonts` and others, `make-fonts-conf.nix`), but
  does not wrap the headless shell. Screenshots taken on Linux and on macOS will differ in their
  fonts.
- Touch and keyboard drags under either runner. The dnd-kit research drove both with Playwright, and
  touch through the DevTools protocol; Playwright Test has the same page, and Vitest offers `cdp()`
  for Chromium, which was not tried.
- EpiTrello's real web app and server under Playwright's `webServer`: the prototype served a Vite
  page with no server.
- nixpkgs' own `playwright-test`, which brings `@playwright/test` and sets `PLAYWRIGHT_BROWSERS_PATH`
  in its wrapper, so nothing would need pinning. It needs the tests to resolve `@playwright/test`
  through `NODE_PATH`, which ES modules do not read; not tried.
- Coverage of a Playwright run.
- Browsers other than Chromium.
