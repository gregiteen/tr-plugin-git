---
title: Commit Context and Conflict Resolution
description: How Git records commit intent and uses it in inspection, handoffs, and conflict proposals.
type: guide
tags: [git, commits, decision, conflicts, ssss]
---

# Commit Context and Conflict Resolution

## Commit records

After a successful checked `commit`, the Git plugin appends a `git.commit_context` event for the new HEAD once per SHA in the repository's commit-context ledger. Dry runs and status-only invocations skip this step. The record includes the message, changed paths, session, tracker items, decision text, and rules derived from commit messages and trailers. Session environment values take precedence in the order `CLAUDE_SESSION_ID`, `CODEX_SESSION_ID`, then `TR_SESSION_ID`. A named decision is also passed to `total-recall remember decision --project`. A separate `git.commit_memory` event records whether the memory write succeeded, failed, or was skipped. Commit-triggered OpenWiki refresh was removed. OpenWiki owns the nightly refresh task and exposes its placement through `total-recall openwiki schedule`. [Post-commit guard](../../src/ops/commit-memory.mjs) · [Commit context helpers](../../src/lib/context.mjs)

## Resolve a conflict

Run `total-recall git resolve --json` to preview the conflicted paths. The plugin reads the unmerged index, identifies the other commit through `MERGE_HEAD`, `CHERRY_PICK_HEAD`, or `REBASE_HEAD`, and retrieves commit context for both sides. For each supported text path, it sends both sides and their intent to `total-recall decision run --state … --questions … --json`. This uses Decision's configured default route. Binary, symlink, submodule, unsafe path, and multiple-head cases require manual resolution. [Resolution implementation](../../src/ops/resolve.mjs) · [Commit context helpers](../../src/lib/context.mjs)

The response yields an `ours` or `theirs` proposal only when Decision permits action and reports finite confidence from 0.8 through 1. Other accepted responses yield a `manual` proposal. A missing stage on the selected side means deletion. `resolve --apply` refuses a batch containing any manual proposal. It also rechecks the conflict index, target paths, and original bytes before writing and staging the batch. [Resolution implementation](../../src/ops/resolve.mjs)

Recognized structured Decision errors become fixed, actionable diagnostics, including failures involving the `decision/default` model profile, Auth credentials, endpoint configuration, provider execution, or ledger writes. Unknown owner errors use a generic diagnostic, and arbitrary child output is suppressed. [Resolution implementation](../../src/ops/resolve.mjs) · [Resolution tests](../../src/ops/resolve.spec.mjs)

## Related operations

| Command | Behavior |
| --- | --- |
| `total-recall git why <file>:<line> --json` | Blames the line at `HEAD` and shows the associated commit record or message-derived context. [Why implementation](../../src/ops/why.mjs) |
| `total-recall git message --json` | Drafts a message from staged files, diff statistics, and available active tracker context. It requires staged changes and rejects an ambiguous tracker selection. [Message implementation](../../src/ops/message.mjs) · [Tracker lookup](../../src/lib/context.mjs) |
| `total-recall git group [--apply] [--json]` | Previews attribution of dirty files and hunks to recorded sessions. Apply uses private indexes and guarded commits, and refuses overlapping or ambiguous shared changes. [Grouping implementation](../../src/ops/group.mjs) |
| `total-recall git bisect-agent <good> <bad> --json` | Requires a clean tree and runs `total-recall code-quality check --json` as the bisect test, then resets the bisect session. [Bisect implementation](../../src/ops/bisect.mjs) |
| `total-recall git handoff <branch> [--out <file>] [--json]` | Bundles a local branch, its active tracker, and related project memory into a validated SSSS backup bundle. The default name is a filename-safe form of the branch followed by `.ucw.json`. An existing output path is refused. [Handoff implementation](../../src/ops/handoff.mjs) |
