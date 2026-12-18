# SimulatedProfessionalWork

Epitech's B-PRO-500 module, *Simulated Professional Work*, done solo. The module's catalogue and
grading criteria are in
[`docs/subject/B-PRO-500_professionalwork.pdf`](docs/subject/B-PRO-500_professionalwork.pdf). The
project is [`epitrello/`](epitrello/), a Trello clone, with its own `AGENTS.md`.

## The organisation's conventions

Planning, issues, branches, commits and pull requests follow the conventions shared across the
`Holo-Org` organisation, in [`Holo-Org/.github`](https://github.com/Holo-Org/.github). Read its
`AGENTS.md` before planning work or opening an issue or a pull request. It leads to:

- `CONTRIBUTING.md`: commits, branches, pull requests and issues.
- `docs/planning.md`: issue types, their fields, and how work is scheduled.
- `docs/labels.md`: the label namespaces.

`gh` prints any of them as it stands on `main`:

```bash
gh api repos/Holo-Org/.github/contents/CONTRIBUTING.md -H 'Accept: application/vnd.github.raw'
```

A skill that names `docs/agents/issue-tracker.md`, `docs/agents/triage-labels.md` or
`docs/agents/domain.md` means the organisation's copy, under `docs/agents/` in `Holo-Org/.github`.

## This repository

- There is no `.git` directory: this is a non-colocated Jujutsu repository. Use `jj`, and give `gh`
  `--repo Holo-Org/SimulatedProfessionalWork` on every call, since it cannot infer one.
- The components are in [`.github/labels.yml`](.github/labels.yml). A pull request's `component:`
  label must be one its linked issue carries: when a change needs another component, add it to the
  issue.
- Work is planned on the [EpiTrello board](https://github.com/orgs/Holo-Org/projects/10), one
  iteration per defence.
- A pull request merges when `/merge` is commented on it after its checks pass. The bot squashes it,
  with the Summary as the commit body.

## Checks

Every check is declared once, in [`jj-vet.toml`](jj-vet.toml), and run by
[jj-vet](https://github.com/renman-ymd/jj-vet): the `push` stage before a push, the `ci` stage in
CI. Run the `ci` stage over a change before opening its pull request:

```bash
jj-vet vet --stage ci -r 'main@origin..@'
```

The tools come from the `ci` devShell of [`flake.nix`](flake.nix). direnv loads its `default`
devShell, which adds jj-vet. Outside direnv, enter it the way [`.envrc`](.envrc) does, through
jj's git store at the working copy's commit. A bare `nix develop` reads this folder, which has no
`.git`, as a path flake, and copies all of it into the Nix store, `.jj/` and `node_modules/`
included ([ADR 0002](epitrello/docs/adr/0002-flake-at-the-root.md)):

```bash
rev=$(jj log -r @ --no-graph -T commit_id)
nix develop "git+file://$(jj git root)?ref=refs/jj/keep/${rev}&rev=${rev}" -c <command>
```

## Skills

No skill is kept in this repository: they are installed globally, in `~/.claude/skills/`, from
[`mattpocock/skills`](https://github.com/mattpocock/skills). The ones used here are `code-review`,
`codebase-design`, `diagnosing-bugs`, `domain-modeling`, `grill-me`, `grill-with-docs`, `grilling`,
`handoff`, `improve-codebase-architecture`, `prototype`, `research`, `setup-matt-pocock-skills`,
`tdd`, `to-spec`, `to-tickets`, `triage`, `wait-what`, `wayfinder` and `writing-for-agents`.

## Domain docs

Single context: EpiTrello's `CONTEXT.md` and `docs/adr/` are in [`epitrello/`](epitrello/).
