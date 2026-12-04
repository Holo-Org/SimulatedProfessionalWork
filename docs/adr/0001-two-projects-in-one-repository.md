# Two projects in one repository

When MAXWELL was paused ([ADR 0002](./0002-maxwell-paused.md)), EpiTrello, which replaces it, was
started in this repository rather than in a new one. The repository is the record of the module,
not of one project: its issues, pull requests and history show how the work was conducted, which
the module grades, and that record runs from MAXWELL's first commit to EpiTrello's last.

Each project lives in its own folder, with its own glossary, decisions and toolchain: MAXWELL's in
`maxwell/`, from devenv, and EpiTrello's in `epitrello/`, from the flake in `nix/`. The root holds
only what both share: the module's subject, the organisation's workflows, the branch rules, and the
checks, declared once in `jj-vet.toml`.

## Consequences

- **One board.** The organisation's board sync follows one project board per repository, so the
  repository's board is EpiTrello's. MAXWELL's sprints stay on the board they were tracked on.
- **One component per project.** MAXWELL's work is labelled `component: Maxwell`; EpiTrello's
  components follow its own architecture.
