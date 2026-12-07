---
title: Git Plugin Quickstart
description: Inspect a checkout and review staged changes with the Total Recall Git plugin.
type: guide
tags: [git, quickstart, diff, audit]
---

# Git Plugin Quickstart

Install the plugin with `npx total-recall plugin install git`. From a local Git checkout, run the audit and staged diff with the installed CLI. [README](../README.md#install) · [CLI entry point](../cli.mjs)

```sh
total-recall git audit --json
total-recall git diff --cached --json
```

In the audit, check `headState`, `branch`, `stagedFiles`, `unstagedFiles`, `untrackedFiles`, and `conflictedFiles`. `unpushedCommits` and `behindCommits` compare against the local upstream ref. A `null` count means the comparison is unavailable. In the diff, `cached: true` confirms the staged comparison and an empty `diffStat` means it produced no changes. Add `--patch` to return patch text in the `patch` field. [CLI entry point](../cli.mjs)

`total-recall git --help` lists plugin operations. `total-recall git help <command>` opens Git's native help. For example, `total-recall git status --short` runs native Git status. [CLI dispatcher](../cli.mjs)

- [Git Home](architecture/git-home.md) for the repository panel and its controls.
- [Git Operations Workflows](workflows/git-operations.md) for audit, identity, diff, and command routing.
- [Linked Worktree Lifecycle](workflows/worktrees.md) for named creation, relocation, and cleanup.
- [Git Hygiene](concepts/git-hygiene.md) and [Auth Store Integration](integrations/auth-store.md) for commit, push, and sign-in behavior.
- [Documentation index](index.md) for the full page list.
