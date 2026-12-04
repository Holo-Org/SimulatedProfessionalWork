# Do Eden, OpenAPI and JWT work with Elysia 2.0.0-rc.6?

Research date: 2026-12-04.

## Verdict

**Yes, all three, through their 2.0 release candidates published under the new `@elysia` npm
scope. The `@elysiajs` packages, still the ones the website documents, fail on rc.6.** EpiTrello
stays on `elysia@2.0.0-rc.6`; neither the fallback to 1.4.32 nor a change to
[ADR 0001](../adr/0001-solid-2-and-elysia-2-on-bun.md) is needed.

| Plugin | Package that works on rc.6 | Peer range | Typed through Eden | Runs |
| --- | --- | --- | --- | --- |
| Eden | `@elysia/eden` 2.0.0-rc.1 | `elysia >= 2.0.0-rc.0` | yes, requests and responses | yes |
| OpenAPI | `@elysia/openapi` 2.0.0-rc.1 | `elysia >= 2.0.0-rc.0` | n/a | yes, OpenAPI 3.1.2 and a Scalar page |
| JWT | `@elysia/jwt` 2.0.0-rc.0 | `elysia >= 2.0.0-rc.0` | yes, `session.sign` and `session.verify` | yes, signs, verifies, rejects a tampered token |

| Plugin | `@elysiajs` package (npm `latest`) | Result on rc.6 |
| --- | --- | --- |
| Eden | 1.4.9 | Runs, but no layout gives full types (see below) |
| OpenAPI | 1.4.17 | Throws at `.use()`: `GET /openapi: "body" is not a schema` |
| JWT | 1.4.2 | Does not load: `Export named 'getSchemaValidator' not found` |

Pin the three `@elysia` packages exactly, as Elysia is: they are release candidates, and a range
would let a later candidate in.

Two facts the website does not show:

- **The plugins moved scope.** The latest commit in each repository is ":tada: feat: use @elysia
  scope" (2026-04-23), and `package.json` on `main` of `elysiajs/eden` and `elysiajs/elysia-jwt`
  now reads `@elysia/eden` and `@elysia/jwt`. The 2.0 candidates exist only under `@elysia`, as `rc`
  dist-tags; `latest` is still a 1.4 release in both scopes. Both scopes have the same npm
  maintainer as `elysia` and point at the same `github.com/elysiajs/*` repositories. The
  `@elysiajs` packages are not marked deprecated (`npm view <pkg> deprecated` prints nothing).
- **Elysia 2 takes the hook before the handler.** The installed `get` declares
  `(path, hook, fn)`, and its JSDoc example is `.get('/hook', { query: t.Object(...) }, () => 'hi')`
  (`elysia/dist/base.d.ts`, around line 845). Written in 1.4's order, `(path, fn, hook)`, the
  handler's context is `any` and `noImplicitAny` reports every destructured field. This is also why
  `@elysiajs/openapi` 1.4.17 breaks: it registers its page with `app.get(path, page, { detail })`.

## What was run

A throwaway Bun workspace in the session's scratchpad, outside the repository, with the versions of
`epitrello/bun.lock`: `elysia` 2.0.0-rc.6 (resolving `typebox` 1.4.7, `exact-mirror` 1.2.8,
`openapi-types` 12.1.3), `typescript` 7.0.2, `@types/bun` 1.4.5, under Bun 1.4.4 and Node v24.22.3
from the `ci` devShell of `nix/flake.nix`. A `server` package exported the app's type; a `web`
package imported it as a type only and called it through Eden.

The server, in its final form:

```ts
export const app = new Elysia()
	.use(openapi())
	.use(jwt({ name: "session", secret: "prototype-secret", exp: "1h" }))
	.get("/health", () => ({ status: "ok" as const }))
	.post(
		"/sessions",
		{ body: t.Object({ username: t.String() }), detail: { summary: "Sign in" } },
		async ({ body, session }) => ({ token: await session.sign({ sub: body.username }) }),
	)
	.get(
		"/me",
		{ headers: t.Object({ authorization: t.Optional(t.String()) }) },
		async ({ headers, session, status }) => {
			const claims = await session.verify(headers.authorization?.replace(/^Bearer /, ""));
			if (!claims) return status(401, { error: "unauthorised" as const });
			return { username: claims.sub as string };
		},
	)
	.get("/boards/:id", { params: t.Object({ id: t.Number() }) }, ({ params }) => ({
		id: params.id,
		title: `Board ${params.id}`,
	}));

export type App = typeof app;
```

The client called each route with `treaty<App>("localhost:3948")`, then assigned response fields to
typed variables (`const s: "ok" = health.data.status`, `const n: number = board.data.id`). A second
file held five lines that must not compile if Eden carries the server's types: a number as
`username`, an empty body, an unknown route, a board `id` read as a string, and `status` read as
`"down"`.

### With the `@elysia` 2.0 candidates

- **Install.** One `elysia` in the tree, 2.0.0-rc.6, linked as the peer of all three plugins, even
  though `web` declares no `elysia` of its own. No `@sinclair/typebox`.
- **Types.** `tsc -p .` exits 0 for the server and the client. The five negative lines fail with
  exactly the expected errors (`TS2322` number to string, `TS2741` missing `username`, `TS2339` no
  `nope`, `TS2322` number to string, `TS2322` `"ok"` to `"down"`). The same holds with a
  browser-style `tsconfig` (`lib: ["ESNext", "DOM", "DOM.Iterable"]`, `types: []`), so the web app
  does not need Bun's types to import the server's.
- **Runtime, in-process through `app.handle()`.**

  ```text
  GET /health: 200 {"status":"ok"}
  POST /sessions: 200 {"token":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJhZGEi…"}
  GET /me with token: 200 {"username":"ada"}
  GET /me tampered: 401 {"error":"unauthorised"}
  GET /me without token: 401 {"error":"unauthorised"}
  GET /boards/7: 200 {"id":7,"title":"Board 7"}
  GET /boards/abc: 422 application/problem+json {"type":"validation",…,"detail":"must be number","on":"params",…}
  GET /openapi/json: 200 {"openapi":"3.1.2",…,"paths":{"/health":…,"/sessions":…,"/me":…,"/boards/{id}":…}}
  GET /openapi: 200 text/html (Scalar)
  ```

  The spec carries the request body, the `authorization` header, the path parameter's `number`
  type and the `summary` from `detail`. It has no responses, since the routes declare no `response`
  schema.
- **Runtime, through Eden against a listening server.**

  ```text
  health 200 { status: "ok" } null
  sessions 200 { token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9…" } null
  me 200 { username: "ada" } null
  me (anon) 401 null 401 { error: "unauthorised" }
  board 200 { id: 7, title: "Board 7" } null
  ```

### With the `@elysiajs` 1.4 packages

- **Install.** Bun linked JWT and OpenAPI to the server's rc.6, but gave Eden, in `web` with no
  `elysia` dependency, its own `elysia` 1.4.32. OpenAPI also pulled `@sinclair/typebox` 0.34.52,
  its peer, while Elysia 2 uses `typebox` 1.x.
- **JWT 1.4.2** fails on import: `SyntaxError: Export named 'getSchemaValidator' not found in module
  '…/elysia@2.0.0-rc.6/…/dist/index.mjs'`. Its types are also off: it declares
  `Elysia<"", { decorator: … }, …>` in 1.4's parameter order, and Elysia 2 inserted `Scope` as the
  class's second parameter, so the decorator lands in `Scope` and `session` is missing from the
  context (`TS2339: Property 'session' does not exist`). `skipLibCheck` hides the mismatch rather
  than reporting it.
- **OpenAPI 1.4.17** type-checks, then throws at `.use(openapi())`:
  `[Elysia] GET /openapi: "body" is not a schema — use t.Object({ ... })`, because it passes its
  page `Response` where Elysia 2 expects the hook.
- **Eden 1.4.9** runs: the same five calls return the same statuses and data. Its types never
  fully work:
  - With Eden on its own `elysia` 1.4.32, request and response types flow (all five negative lines
    fail as expected), but `treaty<App>` itself fails its constraint: `TS2344: Type 'AddRoute<…>'
    does not satisfy the constraint 'Elysia<any, any, any, any, any, any, any>'`.
  - With `elysia` 2.0.0-rc.6 added to `web` so Eden shares the server's, the constraint passes and
    request types flow, but every response's `data` is `{}` (`TS2339: Property 'status' does not
    exist on type '{}'`).
- TypeScript is not the cause: the handler-order errors are identical under TypeScript 6.0.3, the
  major that Elysia rc.6 lists in its own `devDependencies`.

## Not established

- Whether the `@elysia` candidates hold on `elysia` 2.0.0-rc.7, published on 2026-12-04. Their peer
  range admits it; it was not installed.
- Eden inside the Solid web app built by Vite and run in a browser. The client ran under Bun, and
  its types were checked with a browser-style `tsconfig`, not with `web/tsconfig.json` itself.
- OpenAPI response schemas, whether declared with `response` or inferred from types.
- JWT carried in a cookie rather than a header, and JWT with a `schema` for its claims.

## Sources

- The installed packages: `elysia/package.json` and `elysia/dist/base.d.ts` (2.0.0-rc.6);
  `@elysiajs/jwt/dist/index.d.ts` and `index.mjs` (1.4.2); `@elysiajs/openapi/dist/index.mjs`
  (1.4.17), around line 8190.
- `npm view` of each package's `dist-tags`, `versions`, `time`, `peerDependencies`, `maintainers`,
  `repository.url` and `deprecated`, on 2026-12-04.
- https://github.com/elysiajs/eden/commit/54eaa418c60a8df273a2256b8efc4f71b496a39a, ":tada: feat:
  use @elysia scope", and `package.json` on `main` of https://github.com/elysiajs/eden and
  https://github.com/elysiajs/elysia-jwt, read through the GitHub API.
- https://github.com/elysiajs/elysia-openapi, whose latest commits are the 1.4.17 security release
  (2026-11-04).
