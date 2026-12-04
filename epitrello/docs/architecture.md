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

**Vite**, with `@solidjs/vite-plugin`, serves the web app in development and builds it into static
files in `web/dist/client`. In its start mode, the plugin generates the entries around
`src/App.tsx` and `src/Document.tsx`, so there is no `index.html`.

**Vitest**, with jsdom and `@solidjs/testing-library`, tests the web app's components.

**Elysia 2** routes the API's requests and validates their input. Its tests call the app itself
through `app.handle`, with no network.

**Biome** formats and lints the whole workspace, from one configuration.

**Nix** provides the toolchain, from the flake in the repository's `nix/` folder
([ADR 0002](adr/0002-flake-in-a-subfolder.md)). From D07 it also builds the packages and runs the
checks, and its NixOS module deploys EpiTrello.

**jj-vet** runs the checks, declared once in the repository's `jj-vet.toml`: before a push, and in
CI.

## Not decided yet

Storage, accounts and sign-in, drag and drop, the API's contract, how the web app's files are
served in production, and how deployment works are open questions on the wayfinder map. This page
records each answer once it is made.
