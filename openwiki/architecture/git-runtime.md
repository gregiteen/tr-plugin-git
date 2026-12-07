---
title: Git Runtime Architecture
description: How Git subprocesses, host-provided state, guarded commits, and undo snapshots work.
type: architecture
tags: [git, runtime, state, undo]
---

# Git Runtime Architecture

Native passthrough runs Git with inherited terminal I/O. The CLI's audit, diff, and worktree reads capture Git output with `LC_ALL=C`, `GIT_OPTIONAL_LOCKS=0`, and `GIT_TERMINAL_PROMPT=0`, with a 15-second timeout and 64 MiB output buffer. Feature operations receive the working directory, environment, JSON setting, and a Git subprocess function. [CLI dispatcher](../../cli.mjs)

## Host state and commits

Operations that use persistent plugin state require an absolute `TR_PLUGIN_STATE_DIR`. They load the host's `PluginStateStore` from `TR_PACKAGE_ROOT` when supplied and validate the package name `total-recall-brain`. Without that override, they resolve the installed package. State files use the `git` owner. The commit-context ledger is keyed by a hash of the repository's Git common directory, so linked checkouts share commit context. [Runtime state](../../src/lib/runtime.mjs) · [Guard support](../../src/ops/_support.mjs) · [Commit context](../../src/lib/context.mjs)

The `commit` operation checks configured and effective author and committer identity, symbolic HEAD, and the unmerged index. It runs Git with inherited I/O for editors and hooks and with the Auth credential-helper configuration. See [Git Hygiene](../concepts/git-hygiene.md) for the publication guards and [Commit Context and Conflict Resolution](../workflows/commit-context.md) for the post-commit ledger. [Commit operation](../../src/ops/commit.mjs) · [Auth implementation](../../src/ops/auth.mjs)

## Undo snapshots

The undo guard recognizes `reset --hard`, path checkout with `--`, `restore`, non-preview `clean`, forced branch deletion, `stash drop` and `stash clear`, `rebase`, `filter-branch`, and `update-ref -d`. It records HEAD, refs, stash entries, and working-tree data before the command. Ignored files are included in snapshots for `clean` with `-x` or `-X`. Git objects used for recovery are pinned under `refs/git-plugin/undo/`. The guard refuses the destructive command if it cannot save a snapshot. [Undo implementation](../../src/ops/undo.mjs)

The usual snapshot uses `git stash create` for tracked changes. When that fails with unmerged index entries present, the plugin snapshots tracked working-tree content through a private index. This fallback recovers file content only. The original conflict stages and merge state are outside the snapshot. Other stash failures still prevent the command. [Undo implementation](../../src/ops/undo.mjs) · [Undo tests](../../src/ops/undo.spec.mjs)

`total-recall git undo --list --json` lists snapshots for the current repository and worktree. `total-recall git undo <event>` restores a selected snapshot, first saving the current state. With no event ID, it selects the latest unused snapshot taken for a command other than `undo`. Restoration resets refs and HEAD, applies any saved stash with its index, copies saved file content, and reconstructs the stash stack. [Undo implementation](../../src/ops/undo.mjs)
