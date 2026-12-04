# Bun 1.4.5 security fixes compared with 1.4.4

Research date: 2026-12-04.

**Verdict: not a must-have for a small Elysia + Solid app, but worth taking when nixpkgs offers it.** Bun's blog calls 1.4.5 "a security release" covering HTTP/3, TLS and DNS, but it names no CVEs and gives no per-fix detail. The only published GitHub security advisory fixed in 1.4.5 (GHSA-p268-p2w7-qr8x, high, CVSS 8.1) is a use-after-free in the bundled LSQUIC library. It is reachable only if the server enables HTTP/3 (`http3: true`) or uses `node:quic`, and HTTP/3 is experimental and off by default. If the app serves plain HTTP/1.1 or HTTP/2 through Elysia, that advisory does not apply. The other security-labelled changes (c-ares, llhttp, BoringSSL, zstd and zlib fixes) have no published advisory, so their impact is not established. The serious 1.4.4 issues (brotli, emSign CAs, QPACK) were already fixed in 1.4.4, so the nixpkgs version is not behind on those. The nixpkgs update PR is approved twice and merge-bot eligible, so the wait should be short.

## What 1.4.5 changes

Security-relevant items only.

- The release is described as a security release with fixes for HTTP/3, TLS and DNS. The blog lists the affected APIs (`Bun.serve`, `fetch`, `node:tls`, `node:http`, `node:dns`, `node:zlib` and others) but does not say which fix touches which API, and cites no CVE. Source: https://bun.com/blog/bun-v1.4.5
- LSQUIC updated 4.9.4 to 4.11.2. This fixes the use-after-free in HTTP/3 header decoding (see GHSA-p268-p2w7-qr8x below). Sources: https://bun.com/blog/bun-v1.4.5 and https://github.com/oven-sh/bun/security/advisories/GHSA-p268-p2w7-qr8x
- Other dependency bumps listed: c-ares 1.34.8 to 1.34.9, SQLite 3.53.4 to 3.54.1, llhttp 9.4.2 to 9.4.4, BoringSSL "August 2026" to "November 2026". The blog gives no reason for each. Source: https://bun.com/blog/bun-v1.4.5
- TLS behaviour changes: an expired certificate from an unknown issuer now reports `CERT_HAS_EXPIRED`; `allowPartialTrustChain` with `crl` now requires the chain to end at a self-issued certificate; custom root certificates are validated more strictly (bundled roots are not affected). Source: https://bun.com/blog/bun-v1.4.5
- SQLite 3.54 stops `ALTER TABLE` adding, renaming or dropping a column named `rowid`, `oid` or `_rowid_`, and runs the `setAuthorizer()` callback for functions in DEFAULT expressions. On macOS Bun uses the system SQLite. Source: https://bun.com/blog/bun-v1.4.5
- Two small commits that look security-related from their titles only: "zstd: zero the bytes after the decoded literals (#49287)" and "zlib: check the window size of a header before storing it". Neither has an advisory or a stated impact. Source: https://github.com/oven-sh/bun/compare/bun-v1.4.4...bun-v1.4.5 (read through the GitHub API; 24 commits in total, most of them CI and release plumbing). Their impact is **not established**.
- The GitHub release page for `bun-v1.4.5` contains only install instructions and a link to the blog post; no changelog. Source: https://github.com/oven-sh/bun/releases/tag/bun-v1.4.5

## Advisories and CVEs

Published advisories on oven-sh/bun (the repository lists four), with the affected range of the `bun` package as given by GitHub.

| Advisory | Summary | Severity | Affected | Fixed in |
| --- | --- | --- | --- | --- |
| GHSA-p268-p2w7-qr8x (no CVE) | Bundled LSQUIC use-after-free in HTTP/3 header decoding | high, CVSS 8.1 | >= 1.3.14, < 1.4.5 | 1.4.5 |
| GHSA-cf8x-9m69-3gg3 (no CVE) | HTTP/3 QPACK amplification: remote memory exhaustion and CPU stall | high | >= 1.3.14, < 1.4.4 | 1.4.4 |
| GHSA-663w-cv8g-jj2p (CVE-2026-111497) | Bundled brotli decoder out-of-bounds write | high | >= 1.0.21, < 1.4.4 | 1.4.4 |
| GHSA-26q8-h657-pf84 (no CVE) | Bundled roots trust compromised eMudhra (emSign) intermediate CAs | high | < 1.4.4 | 1.4.4 |

Details relevant to this app:

- GHSA-p268-p2w7-qr8x: exposed only if the server sets `http3: true` or uses `node:quic`; HTTP/3 is "experimental and off by default"; HTTP/1.1 and HTTP/2 are not affected; the `fetch` HTTP/3 client is used only on request and is treated as possibly affected. The advisory says an LSQUIC maintainer showed the bug can lead to remote code execution in another server using LSQUIC; whether this is exploitable in Bun is not stated. Workaround: leave `http3` off. https://github.com/oven-sh/bun/security/advisories/GHSA-p268-p2w7-qr8x
- GHSA-cf8x-9m69-3gg3 (fixed in 1.4.4, so already in nixpkgs): also HTTP/3 only. https://github.com/oven-sh/bun/security/advisories/GHSA-cf8x-9m69-3gg3
- GHSA-663w-cv8g-jj2p (fixed in 1.4.4): affects `fetch` (which decodes `Content-Encoding: br` by default), `node:zlib` brotli and `DecompressionStream`; not limited to HTTP/3. The advisory says Bun's own impact was not tested. https://github.com/oven-sh/bun/security/advisories/GHSA-663w-cv8g-jj2p ; CVE record: https://nvd.nist.gov/vuln/detail/CVE-2026-111497
- GHSA-26q8-h657-pf84 (fixed in 1.4.4): affects every TLS client connection using the default trust store, including `bun install`. https://github.com/oven-sh/bun/security/advisories/GHSA-26q8-h657-pf84
- All four advisories note that `bun build --compile` executables stay affected until rebuilt. Not relevant if the app is run with `bun` directly rather than compiled.
- No other CVE for Bun was found: `gh api '/advisories?affects=bun'` returned only GHSA-4j66-8f4r-3pjx (CVE-2025-8022, withdrawn) and GHSA-v9mx-4pqq-h232 (CVE-2024-21548, prototype pollution). Their affected versions were not checked against 1.4.4 here, so whether either predates 1.4.4 is **not established**; the Advisory Database lists them at https://github.com/advisories/GHSA-4j66-8f4r-3pjx and https://github.com/advisories/GHSA-v9mx-4pqq-h232. An NVD keyword search for "bun.sh" and "oven-sh bun" returned no results (the NVD API query is not a complete CVE search, so absence is only indicative).
- Whether the blog's "security fixes for DNS" and "HTTP/1.1" (llhttp, c-ares) correspond to any unpublished advisory is **not established**.

## nixpkgs status

Checked on 2026-12-04 with `gh`.

- `pkgs/by-name/bu/bun/package.nix` on nixpkgs master still has `version = "1.4.4"`. https://github.com/NixOS/nixpkgs/blob/master/pkgs/by-name/bu/bun/package.nix
- PR NixOS/nixpkgs#592725, "bun: 1.4.4 -> 1.4.5": state OPEN, not draft, opened 2026-11-24 by the r-ryantm update bot, last updated 2026-12-01. https://github.com/NixOS/nixpkgs/pull/592725
- Two approvals (2026-11-27 and 2026-12-01), labels "12.approvals: 2", "12.approved-by: package-maintainer" and "2.status: merge-bot eligible". All CI checks reported success or were skipped (backport jobs); no comments. Rebuild labels: 11-100 packages on Linux and on Darwin.
- It is therefore ready to be merged by the merge bot or a committer, but it had not been merged at the time of checking. When it will merge, and when it will reach nixpkgs-unstable (after channel evaluation), is **not established**.

## Sources

- https://bun.com/blog/bun-v1.4.5
- https://github.com/oven-sh/bun/releases/tag/bun-v1.4.5
- https://github.com/oven-sh/bun/compare/bun-v1.4.4...bun-v1.4.5
- https://github.com/oven-sh/bun/security/advisories/GHSA-p268-p2w7-qr8x
- https://github.com/oven-sh/bun/security/advisories/GHSA-cf8x-9m69-3gg3
- https://github.com/oven-sh/bun/security/advisories/GHSA-663w-cv8g-jj2p
- https://github.com/oven-sh/bun/security/advisories/GHSA-26q8-h657-pf84
- https://nvd.nist.gov/vuln/detail/CVE-2026-111497
- https://github.com/advisories/GHSA-4j66-8f4r-3pjx
- https://github.com/advisories/GHSA-v9mx-4pqq-h232
- https://github.com/NixOS/nixpkgs/pull/592725
- https://github.com/NixOS/nixpkgs/blob/master/pkgs/by-name/bu/bun/package.nix
