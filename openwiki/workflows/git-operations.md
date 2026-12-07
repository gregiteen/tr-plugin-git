---
title: Git Operations Workflows
description: Inspect repository state, configured identity, and diffs through the Git plugin.
type: guide
tags: [git, audit, identity, diff, worktree]
---

# Git Operations Workflows

## Audit a checkout

`total-recall git audit --json` reads the current worktree with Git's porcelain status. The report includes `headState` (`branch`, `detached`, `unborn`, or `unknown`), the branch, dirty-file counts, stash count, last commit, errors, and an observation timestamp. Ahead and behind are measured against the local upstream tracking ref. When its state is unavailable, the counts are `null`. Missing Git and a directory outside a worktree return a failure. An essential status or HEAD check failure can still return a partial report with exit 1. [Audit implementation](../../cli.mjs)

## Inspect identity

`total-recall git identity --json` reports `user.name` and `user.email` with their Git config origins. It lists author-email counts from `git log` and totals commits attributed to the machine-email patterns recognized by the audit. Missing or machine-derived current configuration returns exit 1. Historical machine addresses are reported separately. [Identity implementation](../../cli.mjs)

## Compare changes

| Invocation | Comparison |
| --- | --- |
| `total-recall git diff --json` | Working tree against the index. |
| `total-recall git diff --cached --json` | Index against Git's default staged base. |
| `total-recall git diff --base <ref> --json` | Working tree against the resolved commit. |
| `total-recall git diff --cached --base <ref> --json` | Index against the resolved commit. |

The plugin form returns `diffStat` by default or `patch` with `--patch`. It also returns `ok`, `cached`, `base` (the supplied ref or `null`), and `timestamp`. It disables external diff and text conversion and fails if the requested base cannot be resolved as a commit. Plain `diff` without `--json` or `--base` runs native Git with the supplied options. [Diff implementation](../../cli.mjs)

## Move from inspection to action

```sh
total-recall git worktree-list --json
total-recall git worktree-root --json
total-recall git worktree-create review --base HEAD --json
total-recall git worktree-remove /absolute/path/to/review --if-landed --json
```

The inventory returns the current checkout path and registered records. A branch, detached marker, lock, or prunable marker appears when present in Git's output. Creation accepts a name. Removal accepts the registered path reported by listing or creation. See [Linked Worktree Lifecycle](worktrees.md) for eligibility and placement. [Worktree commands](../../cli.mjs) · [Worktree creation](../../src/ops/worktree-root.mjs)

Commands such as `log`, `status`, and `pull` take the native Git route. `commit` is a checked operation, and native commands such as `push` and `worktree add` can be guarded. `total-recall git --help` lists plugin operations and `total-recall git help <command>` delegates help to Git. See [Git Hygiene](../concepts/git-hygiene.md) for the publication rules. [CLI dispatcher](../../cli.mjs)
