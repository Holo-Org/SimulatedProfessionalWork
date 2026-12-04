# The flake lives in `nix/`, and builds come from jj's git store

EpiTrello's toolchain, and later its packages, checks and NixOS module, come from Nix, with no
container image anywhere. The flake sits in the repository's `nix/` folder rather than at its root.

The repository is a non-colocated Jujutsu repository: it has no `.git` directory. Nix only filters a
flake's source through git, so a flake at the root would be a path flake, copying the whole folder
into the store on every evaluation, `.jj/` and `node_modules/` included. A flake in `nix/` copies
only `nix/`, which is all the devShells need.

Builds that need EpiTrello's sources cannot reach them from `./nix`, since pure evaluation refuses
paths outside the flake. They go through the git store jj keeps instead, pinned to the commit to
build:

```bash
rev=$(jj log -r @ --no-graph -T commit_id)
nix build "git+file://$(jj git root)?ref=refs/jj/keep/$rev&rev=$rev&dir=nix#…"
```

That copy holds only what jj tracks, so `.jj/`, `node_modules/` and every ignored file stay out. In
CI the checkout is a plain git repository, so the same flake should see the tracked files directly;
the first package build, in sprint 7, is where that is confirmed.
