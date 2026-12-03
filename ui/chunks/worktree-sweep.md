---
type: ui-chunk:chunk
title: Sweep idle linked worktrees
description: Preview which linked worktrees across registered repositories are clean, landed and idle, read every keep reason, then remove the eligible ones.
timestamp: "2026-12-03T06:20:00Z"
plugin: git
id: worktree-sweep
intents: [sweep idle git worktrees, preview worktree cleanup, see why a worktree was kept, reclaim disk space from landed worktrees]
surfaces: [page, right]
operations: [worktree-sweep]
data: ["worktree-sweep:/ok", "worktree-sweep:/apply", "worktree-sweep:/idleHours", "worktree-sweep:/observedAt", "worktree-sweep:/freeBeforeBytes", "worktree-sweep:/freeAfterBytes", "worktree-sweep:/repositories/0/originCommit", "worktree-sweep:/repositories/0/worktrees", "worktree-sweep:/repositories/0/errors", "worktree-sweep:/errors"]
---

<style>
  .ledger-sweep { padding:var(--spacing-md); border:1px solid var(--color-border); border-radius:var(--radius-md); background:var(--color-surface); }
  .ledger-sweep h2 { margin-top:0; }
  .ledger-sweep dl { display:grid; grid-template-columns:max-content 1fr; gap:4px var(--spacing-md); margin:0 0 var(--spacing-md); }
  .ledger-sweep dt { font-family:var(--typography-mono-font-family); color:var(--color-accent); }
  .ledger-sweep dd { margin:0; }
  .ledger-sweep .ledger-sweep-apply { margin:0; padding-inline-start:var(--spacing-md); border-inline-start:3px solid var(--color-danger); }
  .ledger-sweep small { color:var(--color-muted); }
  @media (max-width: 480px) { .ledger-sweep dl { grid-template-columns:1fr; } }
</style>
<section class="ledger-sweep">
  <h2>Preview the sweep before applying it</h2>
  <p>A sweep without <code>--apply</code> changes nothing. It fetches each origin default branch and gives every linked worktree one action with its reasons.</p>
  <dl>
    <dt>would-remove</dt><dd>Clean, landed on the origin default branch, unused and idle for the minimum hours.</dd>
    <dt>would-prune</dt><dd>The folder is missing and the stale registration holds no commits.</dd>
    <dt>kept</dt><dd>Every reason is listed: commits outside the default branch, uncommitted files, protected ignored paths, a running process, a lock, a recent change, or a check that could not run.</dd>
  </dl>
  <p class="ledger-sweep-apply"><strong>Removal.</strong> Apply rechecks each worktree, then uses Git’s ordinary removal without force. Branch refs stay, and stashes recorded on a removed branch are reported with their commit IDs.</p>
  <small>A repository whose origin could not be verified keeps all of its worktrees and marks the report incomplete.</small>
</section>
