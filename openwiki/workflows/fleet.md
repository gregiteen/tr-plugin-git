---
title: Fleet and Unmerged Work
description: Inspect registered projects, locate commits across nodes, and identify work outside the default branch.
type: guide
tags: [git, fleet, mesh, registry, unmerged]
---

# Fleet and Unmerged Work

```sh
total-recall git fleet --json
total-recall git fleet --all-nodes --json
total-recall git where <commit> --local --json
total-recall git unmerged --registered --json
```

## Registered projects and partial results

These scans share a registry reader. It first tries `total-recall brain list --json` and accepts an array or an object containing `projects`, `brains`, or `repositories`. If the list is unavailable, it reads `GIT_PLUGIN_REGISTRY_FILE` or `config/project-registry.json` under the global brain. It skips global rows, scans each unique absolute path once, and reports malformed rows by one-based row number, including the name or path when available. Valid rows are still scanned when some are malformed. [Registry reader](../../src/ops/_registry.mjs)

Read `nodes[].errors` for `fleet` and `where`, or `registryErrors` for malformed registry rows in `unmerged --registered`. These commands return exit 1 for incomplete reports while retaining usable results. Mesh scans keep valid peer reports even when the peer exits 1 with reported errors. Unavailable peers or invalid peer responses are represented with an error. [Fleet and where](../../src/ops/fleet.mjs) · [Unmerged report](../../src/ops/unmerged.mjs)

## Fleet and commit location

- `fleet` defaults to the current node. It reports dirty state, ahead and behind counts, divergence, stashes older than 30 days, possible abandoned worktrees, and the outstanding `unmerged` count where available. It reports missing registered paths and identifies ordinary folders as non-repositories. Its synchronization comparisons use local refs without a fetch. [Fleet implementation](../../src/ops/fleet.mjs)
- Each linked worktree row includes path, branch or detached state, HEAD, `unmergedCommits` relative to locally known default refs, `uncommitted`, last commit and file activity, process use, allocated bytes, directory presence, and `insideRoot` and `placement`. A missing measurement is reported as unknown. The 30-day abandonment measurement is an inventory hint. See the [sweep](worktrees.md#sweep-registered-repositories) for cleanup eligibility based on a verified fetch. [Fleet implementation](../../src/ops/fleet.mjs) · [Worktree inspection](../../src/ops/_worktree-inspection.mjs)
- `where <commit>` accepts 4 to 64 hexadecimal characters. It scans mesh nodes by default and accepts `--local` for this node alone. For repositories with the object, it reports refs containing the commit and registered checkouts whose HEAD descends from it. Object presence and checkout ancestry are separate fields. [Fleet and where](../../src/ops/fleet.mjs)

## Unmerged report

`unmerged` defaults to the current repository. `--registered` scans the project registry and skips plain folders. It selects the first available default branch from local `origin/HEAD`, `main`, `master`, or `init.defaultBranch`, then uses the available local and origin-tracking refs without fetching. Branch entries count only non-merge commits outside those refs that Git reports as patch-unique against the first available default ref (local first). [Unmerged implementation](../../src/ops/unmerged.mjs)

The report counts branches and worktree entries with outstanding work. Worktree entries show uncommitted files or detached HEAD commits unreachable from branch, tag, and remote refs. The primary checkout on the default branch is omitted from that worktree inspection. Branches configured with `total-recall git config --add totalrecall.keepBranch <name>` appear in `kept` when they have outstanding commits and are excluded from the total. Missing or prunable worktree records appear in `prunable` and are also excluded. The manifest declares `unmerged --json` as the startup check. [Unmerged implementation](../../src/ops/unmerged.mjs) · [Plugin manifest](../../plugin.json)
