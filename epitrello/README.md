# EpiTrello

A Kanban project-management application modelled on Trello: boards of lists, holding cards that the
members of a board assign and move from list to list as the work progresses.

EpiTrello is the Trello clone from the catalogue of Epitech's B-PRO-500 module.

## Where things are

| | |
|---|---|
| [User guide](https://holo-org.github.io/SimulatedProfessionalWork/) | How to use EpiTrello, feature by feature. |
| [Roadmap](docs/roadmap.md) | The sprints, one per defence: the MVP, the risks and the working days. |
| [Architecture](docs/architecture.md) | How the pieces fit together, and the role of each technology. |
| [Decisions](docs/adr/) | Why EpiTrello is built the way it is, with the alternatives rejected. |
| [Research](docs/research/) | Findings from primary sources that decisions rest on. |
| [Glossary](CONTEXT.md) | The project's vocabulary. |

## Running it

The toolchain comes from the repository's flake, which direnv loads at the root. From this folder:

```bash
bun install
bun run --filter '*' test
bun run --cwd web dev
bun run --cwd server dev
```

Each package's own scripts are in its `package.json`.

## Building it with Nix

The flake builds the web app's static files as `web`, and the server as `server`, a single
executable compiled by Bun. It reads the packages from `bun.nix`, which bun2nix generates from
`bun.lock`: after any change to `bun.lock`, regenerate it from this folder, in the devShell, or the
flake's `bun-nix` check fails.

```bash
bun2nix --lock-file bun.lock --output-file bun.nix
```

Build through jj's git store, as the root `.envrc` does, so that only the files jj tracks are copied
into the Nix store ([ADR 0002](docs/adr/0002-flake-at-the-root.md)):

```bash
rev=$(jj log -r @ --no-graph -T commit_id)
nix build "git+file://$(jj git root)?ref=refs/jj/keep/${rev}&rev=${rev}#server"
```

`nix flake check`, given the same reference, runs the `ci` stage of `jj-vet.toml` with no network,
one check per derivation, on `node_modules` installed from `bun.nix`.
