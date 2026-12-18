# Architecture

EpiTrello is a web app and an HTTP API, both written in TypeScript, in one Bun workspace with one
lockfile:

```
epitrello/
├── web/       the web app: Solid 2, built by Vite into static files
└── server/    the API: Elysia 2 on Bun
```

The browser loads the web app's static files, and the web app calls the API over HTTP. From D07, it
is to call it through Eden, a client typed from the server's own routes, so that a change to a route
that breaks the web app fails the type check. Eden, OpenAPI and JWT work with Elysia 2's release
candidate through their own 2.0 candidates, under the `@elysia` npm scope rather than `@elysiajs`
([research](research/elysia-2-plugins.md)).

## Technologies and their roles

**Bun** runs the server, installs the packages for the whole workspace, and runs the server's tests.
It comes from nixpkgs, and HTTP/3 stays off: the one advisory Bun's newest release fixes is in its
HTTP/3 support ([research](research/bun-1-4-5-security.md)).

**Node** runs Vite and Vitest, which need Node 22.12 or later. It is the toolchain's, not the
machine's.

**TypeScript** only checks types: Bun and Vite strip them without checking. Both packages extend one
base configuration, `tsconfig.base.json`.

**Solid 2** renders the web app with fine-grained reactivity: a change updates the text or attribute
that depends on it, with no virtual DOM. `@solidjs/router` 2 maps URLs to pages.

**dnd-kit**, through `@dnd-kit/dom` alone, drags cards and lists by pointer, touch and keyboard
([ADR 0005](adr/0005-moving-cards-and-lists.md)). No library written for Solid works on Solid 2, so one module
of the web app owns a board's drag manager and reports each move; the components never import
dnd-kit ([research](https://github.com/Holo-Org/SimulatedProfessionalWork/tree/research/dnd-kit-on-solid-2)).

**Vite**, with `@solidjs/vite-plugin`, serves the web app in development and builds it into static
files in `web/dist/client`. In its start mode, the plugin generates the entries around
`src/App.tsx` and `src/Document.tsx`, so there is no `index.html`.

**Vitest**, with jsdom and `@solidjs/testing-library`, tests the web app's components.

**Playwright Test** drives the web app in a real browser, for what jsdom cannot lay out, such as
dragging a card, and can take the user guide's screenshots in the same run. From D09, it runs in the
`ci` stage in nixpkgs' Chromium headless shell, which the `ci` devShell puts on
`PLAYWRIGHT_BROWSERS_PATH`. Each Playwright release looks for its own browser revision, so
`@playwright/test` is pinned exactly to nixpkgs' `playwright-driver`, and an update of the flake
that moves one moves the other
([research](https://github.com/Holo-Org/SimulatedProfessionalWork/tree/research/browser-tests-through-nix)).

**Elysia 2** routes the API's requests and validates their input. Its tests call the app itself
through `app.handle`, with no network.

**SQLite** keeps EpiTrello's data in one file, opened with Bun's `bun:sqlite` and reached through
**Drizzle ORM**, whose drizzle-kit writes each schema change as a SQL migration
([ADR 0003](adr/0003-sqlite-through-drizzle.md)). The server applies the migrations when it starts,
before it listens, and turns on foreign keys, WAL and a busy timeout on every connection. It reads the
file's path from `EPITRELLO_DATABASE`, which has no default: on the host it points into the service's
state directory, `/var/lib/epitrello/`, and in development into `server/.data/`. Tests open a
`:memory:` database each. Rows are identified by UUIDv7, from Bun's `randomUUIDv7()`. On the host, a
systemd timer snapshots the database every night with SQLite's online backup and keeps seven days of
snapshots, which is also how a bad migration is undone.

**Signing in** is EpiTrello's own code ([ADR 0004](adr/0004-usernames-passwords-and-sessions-in-house.md)):
a username and a password hashed with `Bun.password`'s argon2id, and a session kept as a row in
SQLite, whose opaque token the browser holds in an `HttpOnly` cookie. The web app and the API share
one origin, through Vite's proxy in development, so the server sends no CORS headers and refuses any
request other than `GET` or `HEAD` whose `Origin` is not its own.

**Biome** formats and lints the whole workspace, from one configuration.

**Nix** provides the toolchain, from the flake at the repository's root
([ADR 0002](adr/0002-flake-at-the-root.md)). From D07 it also builds the packages and runs the
checks, and its NixOS module deploys EpiTrello. **bun2nix** turns `bun.lock` into `bun.nix`, from
which Nix fetches every package without a network; it is pinned to the commit of
nix-community/bun2nix#110, since no release yet reads the lockfile Bun 1.4 writes
([research](research/bun2nix.md)).

**jj-vet** runs the checks, declared once in the repository's `jj-vet.toml`: before a push, and in
CI.

**Codecov** gates pull requests on line coverage, from the LCOV reports of both test runners, which
the flake's `coverage` package writes and CI uploads under the flags `web` and `server`. A pull
request merges only with at least 60% of lines covered, and at most 10 points below `main`, as
`codecov.yml` at the repository's root sets. GitHub's own coverage rule needs a Team plan, so it
cannot gate this repository ([research](research/coverage-rule.md)).

**Hugo**, with the Hextra theme, builds the user guide from Markdown in `guide/` into a static site,
published to GitHub Pages at <https://holo-org.github.io/SimulatedProfessionalWork/> on every push
to `main`, from D08. The guide describes what is on `main`, in the languages the interface speaks,
and is organised by [Diátaxis](https://diataxis.fr/): tutorials, how-to guides, reference and
explanation. Its Markdown links relative to each other, so it reads the same on GitHub, where the
`links` check covers it, and on the site. Nix builds it without a network: Hextra and FlexSearch,
the search library Hextra would otherwise fetch from a CDN, are pinned by hash. The guide never runs
on EpiTrello's host and sets no cookie, so living on another origin leaves the web app's and API's
shared origin as it is.

## Not decided yet

The API's contract, how the web app's files are served in production on the API's
origin, and how deployment works are open questions on the wayfinder map. This page records each
answer once it is made.
