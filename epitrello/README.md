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
