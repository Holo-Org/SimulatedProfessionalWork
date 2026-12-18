# EpiTrello

A Trello clone in one Bun workspace: the web app in `web/` (Solid 2, Vite), the API in `server/`
(Elysia 2, Bun). The organisation's conventions and this repository's rules are in the root
[`AGENTS.md`](../AGENTS.md).

- **Naming**: [`CONTEXT.md`](CONTEXT.md) is the glossary. Use its terms in code, issues and docs,
  and none of the words it lists under _Avoid_.
- **Plan and dates**: [`docs/roadmap.md`](docs/roadmap.md). **Roles of the technologies**:
  [`docs/architecture.md`](docs/architecture.md). **Decisions**: [`docs/adr/`](docs/adr/).
- **Commands**: each package's scripts are in its `package.json`. Run them from this folder across
  both packages with `bun run --filter '*' <script>`.

## Solid 2

Solid 2 differs from Solid 1 and from React, and code written from memory of either is the commonest
bug. Before writing or changing a component, read the guidance shipped with the installed version,
in `web/node_modules/solid-js/`: `CHEATSHEET.md` and the skills under `skills/`.

## Elysia 2

Elysia is a pinned release candidate. Its documentation for version 2 is at
[next.elysiajs.com](https://next.elysiajs.com/table-of-content/), while elysiajs.com documents the 1.4
line. When the documentation and the installed package's types in `server/node_modules/elysia/`
disagree, the types are the authority.
