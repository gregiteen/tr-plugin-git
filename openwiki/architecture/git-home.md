---
title: Git Home
description: How the native repository panel presents Git state and invokes documented operations through its host.
type: architecture
tags: [git, ui, worktrees, ssss]
---

# Git Home

The former Git card in `ui/card.js` was removed. The manifest now sets `ui.home` to `repository` and registers the `tr-git-home` panel from `ui/home.js`. Its design tokens come from `DESIGN.md`. The manifest declares Auth session verification. [Plugin manifest](../../plugin.json) · [Home implementation](../../ui/home.js) · [Design tokens](../../DESIGN.md) · [Home contract test](../../test/home-contract.test.mjs)

## Repository ledger

On load and refresh, the panel invokes `audit` and `worktree-list` through `host.run`. It shows the branch, local upstream comparison, staged, unstaged, untracked and conflicted counts, stash count, latest commit and observation time. Missing numeric measurements display as a dash. Audit and inventory failures have separate status messages. Worktree rows show the path, branch or detached state, abbreviated HEAD, and applicable Main, Current, Locked, and Prunable labels. [Home implementation](../../ui/home.js) · [CLI responses](../../cli.mjs)

If the host advertises `diff`, **Inspect changed files** opens an on-demand statistics comparison. Select **Working tree** or **Staged changes**, optionally enter a base ref, and choose **Read diff stats**. The panel reads the `diffStat` response. [Home implementation](../../ui/home.js) · [Comparison block](../../ui/chunks/change-comparison.md)

If the host advertises `worktree-create`, enter a name and an optional base ref, which defaults to `HEAD`. The confirmation shows the name and base before creating a detached checkout. The result displays its actual path under the managed root. The remove control is available for an unlocked, non-prunable linked checkout when it differs from the current checkout. It confirms the path and calls `worktree-remove` without `--force`. The panel refreshes the audit and inventory after either action. [Home implementation](../../ui/home.js) · [Create block](../../ui/chunks/create-worktree.md) · [Remove block](../../ui/chunks/remove-worktree.md) · [Linked Worktree Lifecycle](../workflows/worktrees.md)

## SSSS UI blocks

The package ships Markdown blocks under `ui/chunks/`. They declare operations, surfaces, and, where used, JSON data bindings. The panel's own behavior comes from `ui/home.js`. [Package manifest](../../package.json) · [Home implementation](../../ui/home.js)

| Block | Operations or subject |
| --- | --- |
| [Repository ledger](../../ui/chunks/repository-ledger.md), [Upstream divergence](../../ui/chunks/upstream-divergence.md), [Conflict triage](../../ui/chunks/worktree-conflict-triage.md), [Commit identity](../../ui/chunks/commit-identity.md) | `audit`, `diff`, and `identity` for checkout inspection. |
| [Registered worktrees](../../ui/chunks/registered-worktrees.md), [Worktree terminal](../../ui/chunks/worktree-terminal.md) | Worktree inventory and terminal guidance. See the [registered CLI operations](../workflows/worktrees.md) for the current create and remove syntax. |
| [Unmerged work](../../ui/chunks/unmerged-work.md), [Fleet operations](../../ui/chunks/git-fleet-ops.md), [Publish and Auth](../../ui/chunks/git-publish.md) | Unmerged work, fleet and agent workflows, and publishing and recovery. |
