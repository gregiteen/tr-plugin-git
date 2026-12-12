---
title: Linked Worktree Lifecycle
description: Create, inventory, relocate, and clean up linked checkouts with the Git plugin.
type: guide
tags: [git, worktrees, cleanup, relocation, automations]
---

# Linked Worktree Lifecycle

## Configure and create

```sh
total-recall git config --global totalrecall.worktreeRoot /absolute/path/to/.worktrees
total-recall git worktree-root --json
total-recall git worktree-create release-check --base main --json
total-recall git worktree-list --json
```

The plugin reads `totalrecall.worktreeRoot` from global Git config without includes. It defaults to `~/.worktrees` and requires a dedicated directory. `worktree-root --json` reports `root` and `source`. A managed checkout path is `<root>/<primary-checkout-basename>/<name>`. Names use letters, numbers, underscores, hyphens, dots, and spaces, with a letter, number, underscore, or hyphen first and no trailing space or dot. The resolver checks physical paths and rejects destinations inside the primary checkout or paths that escape the managed layout. [Root and creation](../../src/ops/worktree-root.mjs)

`worktree-create <name>` defaults to detached `HEAD`. Use `--base <ref>` to select another commit, `--branch <new-branch>` to create a branch at that base, or `--existing-branch <branch>` to check out an existing local branch. The existing-branch form excludes `--base` and `--branch`. The creation receipt includes `path`, `head`, and `detached`. `worktree-list --json` returns registered worktrees and the current checkout path. [Root and creation](../../src/ops/worktree-root.mjs) · [CLI worktree operations](../../cli.mjs)

The native `total-recall git worktree add` path is guarded too. Its destination must resolve strictly beneath the configured root. The guard resolves relative destinations from Git's effective `-C` directory and preserves recognized Git options. Fleet and sweep report root placement even for worktrees created elsewhere. [Root guard](../../src/ops/worktree-root.mjs) · [Fleet](../../src/ops/fleet.mjs) · [Sweep](../../src/ops/worktree-sweep.mjs)

For an external worktree volume, create the dedicated directory on the mounted volume, set the global root to that directory, and set `totalrecall.worktreeRequireExternal` to `true`. The plugin requires the root to exist on a different filesystem from the home directory; it does not create a replacement root on the internal disk if the volume is missing. These are host-local Git settings, not repository settings.

## Relocate existing worktrees

`total-recall git worktree-relocate --json` previews moves from outside the root, scanning registered repositories plus the current directory and deduplicating by Git common directory. It prefers the original directory name under the managed layout and can choose a hash-suffixed destination when needed. With `--apply`, it rechecks registration, process use, operation markers, and destination before running non-forced `git worktree move`. This preserves edits, branch refs, and detached HEADs when Git moves the checkout. [Relocation implementation](../../src/ops/worktree-relocate.mjs)

Already managed, locked, active, missing, and unverifiable checkouts stay in place. Nested worktrees, registered projects, live plugin paths, shared Git locks, occupied destinations, and cross-filesystem moves can also block relocation. Review each row's `action`, `destination`, `placement`, and `reasons`. An unverified outcome or registry error exits 1. [Relocation implementation](../../src/ops/worktree-relocate.mjs) · [Process and Git state checks](../../src/ops/_worktree-inspection.mjs)

## Remove one linked checkout

`total-recall git worktree-remove <path>` expects a registered linked path and rejects the primary or current checkout. Git refuses ordinary removal of dirty content. `--force` passes Git's force option. For conditional job-end cleanup, use `--if-landed --json`. It verifies reachability from the **local** default branch, applies worktree protections including open-file checks, and uses non-forced removal without the sweep's idle-age threshold. A kept checkout can return `ok: true`, `removed: false`, and a `reason`. A successful guarded merge, including a commit that completes an in-progress merge, also checks branch worktrees newly landed in the local default branch and removes eligible ones. These cleanup paths preserve branch refs. [CLI worktree operations](../../cli.mjs) · [Targeted cleanup and landing guard](../../src/ops/worktree-sweep.mjs)

## Sweep registered repositories

`total-recall git worktree-sweep --json` previews cleanup. `--apply` removes eligible linked checkouts. Both modes read the default branch advertised by `origin`, fetch it into a temporary ref, verify that the fetched tip matches the advertisement, and delete the temporary ref. A failed fetch or verification keeps that repository's worktrees. Sweep eligibility uses commit reachability from the verified remote tip. [Sweep implementation](../../src/ops/worktree-sweep.mjs)

A live checkout is eligible when the tip is reachable, the tree has no local changes or protected ignored paths, and both its last commit and filesystem activity are at least six hours old. `--min-idle-hours <n>` accepts a nonnegative number and overrides six hours. Locks, running processes, Git operation markers, hidden or sparse index paths, nested Git metadata, mounted directories, and incomplete safety checks can keep a checkout. The sweep reports possibly stale operation markers at 24 hours when it detects no worktree process. For missing folders it can prune registrations individually while preserving branch refs. A missing detached registration requires verified reachability before it can be pruned. [Sweep implementation](../../src/ops/worktree-sweep.mjs) · [Worktree inspection](../../src/ops/_worktree-inspection.mjs)

Ignored dependencies, build and cache directories, generated Total Recall indexes, Code Quality reports, and regular `.DS_Store` files qualify as disposable under the built-in rules. An ignored regular file also qualifies when its bytes match the same path in the primary checkout. To mark other generated paths as disposable, add a positive repository-relative pattern such as `total-recall git config --add totalrecall.sweepDisposable 'tmp/generated-*/'`. A trailing slash limits a pattern to directories. Remaining ignored paths protect the checkout, and the report includes their count and up to five paths. Shared stash entries alone leave the checkout eligible for cleanup. Removed branch rows list matching stash selectors, object IDs, and descriptions. [Ignored-path handling](../../src/ops/_worktree-ignored.mjs) · [Sweep implementation](../../src/ops/worktree-sweep.mjs)

Apply saves `<global brain>/logs/git-worktree-sweep.json` with reasons, placements, and the observed commits and changes. The manifest declares `worktree-sweep --apply --scheduled --json` at `23 * * * *` with `per-node` placement. In scheduled mode, the sweep attempts an operator alert when an existing kept checkout older than seven days has uncommitted changes or verified unmerged commits. An incomplete scheduled report has `status: "review"` and exits 2 after reporting coverage. [Sweep implementation](../../src/ops/worktree-sweep.mjs) · [Plugin manifest](../../plugin.json)

### Independent checkout detection

The same sweep reports distinct Git common directories whose origin fingerprints match. Configure additional directories to inventory with `total-recall git config --global --add totalrecall.checkoutScanRoot /absolute/repository-parent`. Direct child repositories in these directories are detection-only; no independent checkout is deleted. Reports contain the matching paths and a fingerprint, not remote credentials. Linked worktrees sharing a common Git directory are not duplicate clones.

## Claude Code lifecycle hooks

Use `total-recall git worktree-claude-hook create` for `WorktreeCreate` and `total-recall git worktree-claude-hook remove` for `WorktreeRemove`. The Git handler reads the hook event as JSON on stdin. Creation uses a matching `worktree-<name>` checkout and branch, hashes names that fall outside the accepted hook-name pattern, and prints the path. It reuses a matching registration or saved branch when present. A new branch starts from local `origin/HEAD` when available, otherwise `HEAD`. Removal checks that the requested path and branch match the managed hook naming and layout, then uses the same local landed check as `--if-landed`. [Hook implementation](../../src/ops/worktree-claude-hook.mjs) · [Root and creation](../../src/ops/worktree-root.mjs) · [Targeted cleanup](../../src/ops/worktree-sweep.mjs)
