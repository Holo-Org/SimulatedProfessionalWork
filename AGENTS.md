# SimulatedProfessionalWork

Epitech's B-PRO-500 module, *Simulated Professional Work*, done solo. The module's catalogue and
grading criteria are in
[`docs/subject/B-PRO-500_professionalwork.pdf`](docs/subject/B-PRO-500_professionalwork.pdf). The
repository holds two projects, each in its own folder with its own `AGENTS.md`:

- [`epitrello/`](epitrello/): the current project, a Trello clone.
- [`maxwell/`](maxwell/): the first project, paused since 04/12/2026. Change it only when the task
  names it.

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
  iteration per defence. MAXWELL's sprints are on [project 5](https://github.com/orgs/Holo-Org/projects/5).
- A pull request merges when `/merge` is commented on it after its checks pass. The bot squashes it,
  with the Summary as the commit body.

## Checks

Every check is declared once, in [`jj-vet.toml`](jj-vet.toml), and run by
[jj-vet](https://github.com/renman-ymd/jj-vet): the `push` stage before a push, the `ci` stage in
CI. Run the `ci` stage over a change before opening its pull request:

```bash
jj-vet vet --stage ci -r 'main@origin..@'
```

The tools come from the `ci` devShell of [`nix/flake.nix`](nix/flake.nix). direnv loads its
`default` devShell, which adds jj-vet; outside direnv, prefix commands with `nix develop ./nix -c`.

## Domain docs

Multi-context: [`CONTEXT-MAP.md`](CONTEXT-MAP.md) points to each project's `CONTEXT.md`. Decisions
about the whole repository are in [`docs/adr/`](docs/adr/); a project's own are in its `docs/adr/`.

## Attribution

**This section overrides the global "never put yourself as a contributor" rule, for this repo
only.** That rule still holds everywhere else.

This is a school project graded partly on how the work was conducted, so who did what needs to be
on the record rather than hidden. Three cases:

- **Claude worked alone, unsupervised** — Claude is the *author*, and I am the committer:

  ```
  jj metaedit -r <rev> --author "Claude <model> <noreply@anthropic.com>"
  ```

  Set this when the change was produced end-to-end without me steering it. Being reviewed by me
  afterwards does not make it mine.

- **I mention Claude in the commit body** — add a trailer, keeping me as author:

  ```
  Co-Authored-By: Claude <model> <noreply@anthropic.com>
  ```

  This is the normal case for work we did together, however much of the text Claude produced. If
  I named Claude in the message, the trailer belongs there too — don't wait to be asked.

- **Neither applies** — no attribution, exactly as the global rule says.

`<model>` is the model that actually did the work — `Opus 5.5`, for instance — never a name copied
from this file or from an earlier commit. The model can change between sessions and even
mid-session, and the attribution should record who really did it.

Two mechanical notes. `signing.behavior = "force"` in this repo, so rewriting a commit re-signs it
with my key: a commit authored by Claude still carries my signature as committer, which is correct
— I am vouching for it. And `jj describe` cannot change authorship, only the description; author
changes go through `jj metaedit`.

## Emacs add-on

**This section overrides the `emacs-addon` skill's rule that `.emacs-addon/` stays untracked and
is never committed, for this repo only.** That rule still holds in every other project.

The rule assumes a shared project, where one person's editor setup should not reach the others.
This one is solo, and how the work is conducted is part of what is graded, so the add-on is
committed with the code to show the tooling behind it. `.gitignore` un-ignores the folder and
keeps its `.direnv` cache ignored. The skill's step 2 ignore check is expected to fail here: skip
it.
