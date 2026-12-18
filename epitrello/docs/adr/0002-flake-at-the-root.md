# The flake lives at the root, and direnv reads it through jj's git store

EpiTrello's toolchain, and later its packages, checks and NixOS module, come from Nix, with no
container image anywhere. The flake sits at the repository's root, in `flake.nix` and `flake.lock`.

The repository is a non-colocated Jujutsu repository: it has no `.git` directory. Nix only filters a
flake's source through git, so a flake at the root would be a path flake, copying the whole folder
into the store on every evaluation, `.jj/` and `node_modules/` included. The `.envrc` avoids that by
loading the flake from the git store jj keeps, pinned to the working copy's commit:

```bash
rev=$(jj log -r @ --no-graph -T commit_id)
use flake "git+file://$(jj git root)?ref=refs/jj/keep/${rev}&rev=${rev}"
```

That copy holds only what jj tracks, so `.jj/`, `node_modules/` and every ignored file stay out. It
also means a change that jj has not recorded in a commit is not in the store: commit, or let jj
snapshot the working copy, before expecting the shell to see it.

The ref is named because the store's `HEAD` points at a branch that does not exist. Without a ref,
Lix 2.95.4 picks one of jj's `refs/jj/keep/*` at random, locks the input to it, and warns that it
cannot update its cached head. jj keeps a ref of that name for every commit it has recorded, the
working copy's included.

Builds that need EpiTrello's sources go through the same store, pinned to the commit to build:

```bash
rev=$(jj log -r @ --no-graph -T commit_id)
nix build "git+file://$(jj git root)?ref=refs/jj/keep/${rev}&rev=${rev}#…"
```

In CI the checkout is a plain git repository, so the flake sees the tracked files directly; the
first package build, in sprint 7, is where that is confirmed.
