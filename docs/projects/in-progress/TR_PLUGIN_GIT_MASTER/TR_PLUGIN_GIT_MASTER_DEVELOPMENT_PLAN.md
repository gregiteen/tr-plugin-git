# TR_PLUGIN_GIT_MASTER — Development Plan

> **Project Prefix**: `TR_PLUGIN_GIT_MASTER`
> **Kanban State**: 🏗️ In Progress
> **Author**: Claude Code (Sonnet 5.5), Mac mini
> **Date**: 2026-12-05
> **Based on audit**: TR_PLUGIN_GIT_MASTER_AUDIT.md (Complete, 95574d1)

Dependent work follows what it needs. A task marked blocked stays blocked until its gate or dependency clears.

## Phase 0 — Consolidation (this change)

Map all 18 open source tasks (audit section 4), write the master, repoint README and project index, archive the originals.

## Phase 1 — Independent verification (agent can close)

1. **M3** Verify audit and identity in a disposable linked worktree and on the installed host.
2. **M4** Inspect the Home card at 360, 768 and 1280 px.

## Phase 2 — Core alignment (needs other repositories)

3. **M1** Core half of the rename (D-CORE-RENAME). Then correct any remaining `git-sentinel` text found in this repository.
4. **M5** Core scaffold bundle sync and `startup_check` support (D-CORE-SCAFFOLD). Needs the current released plugin version.
5. **M2** Rollout and live checks: R13–R19, ssss-projects commit through the plugin, Automations receipts on every node. Needs M1 and M5 so the checks run against the renamed, bundled plugin.

## Phase 3 — Worktree placement close-out

6. **M10** Merge Metaharness `fix/shared-worktree-root` (D-META-WORKTREE). Blocked until the load-admission job finishes.
7. **M11** After M10 and when no active checkout is outside the root: rerun relocation preview and apply, reconcile retained paths, the unreadable `land-a133` fleet row, and the Codex desktop root setting.

## Phase 4 — Operator gates (blocked; Greg decides)

8. **M6** Managed cloud Git installer source.
9. **M7** Repository rename to `tr-plugin-git`.
10. **M8** ssss-projects history rewrite (default: report only).
11. **M9** Push and package publication on Greg's word.

## Phase 5 — Verification

12. **M12** Full owner gate on the Mac mini, node readback and tracker update; move the project to `completed/` only when M1–M11 are closed or Greg retires a gate.
