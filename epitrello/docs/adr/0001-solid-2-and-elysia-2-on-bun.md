# Solid 2 and Elysia 2, on Bun

EpiTrello is written in TypeScript on Bun, with **Solid 2** for the web app and **Elysia 2** for the
server. The stack is chosen by preference and to experiment with it, on familiar ground: its author
has used TypeScript and Bun in nearly every web project, and Solid and Elysia before. The latest
versions are taken wherever they are stable enough not to need upkeep before the end of the module.

- **Solid 2.0.4**, released stable in November 2026, with `@solidjs/router` 2 and
  `@solidjs/vite-plugin` 3, the plugin's stable successor to `vite-plugin-solid`. SolidStart is left
  out: its current release still requires Solid 1.9.
- **Elysia 2.0.0-rc.6**, a release candidate, pinned to that exact version, since a range would let a
  later candidate in with breaking changes. If the candidate does not hold, the fallback is Elysia
  1.4, the current stable line. A prototype on the wayfinder map settles it, with Eden.
- **Bun 1.4.4** from nixpkgs, rather than 1.4.5 from upstream. The one advisory 1.4.5 fixes is in its
  HTTP/3 support, which EpiTrello leaves off
  ([research](../research/bun-1-4-5-security.md)); nixpkgs' update is taken when it lands.
