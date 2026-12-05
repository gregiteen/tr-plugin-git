# TR_PLUGIN_GIT_MASTER — Project Tracker

> **Project Prefix**: `TR_PLUGIN_GIT_MASTER`
> **Kanban State**: 🏗️ In Progress
> **Author**: Claude Code (Sonnet 5.5), Mac mini
> **Date**: 2026-12-05
> **Based on audit**: TR_PLUGIN_GIT_MASTER_AUDIT.md (Complete, 95574d1)
> **Consolidates**: GIT_PLUGIN (18 open of 63), GIT_PLUGIN_QUICKSTART (0 open of 3); archived 2026-12-05

**Counts.** Source open tasks 18 → master tasks 16 (12 open, 4 closed on code evidence). 13 source tasks merged, 4 verified done, 1 obsolete duplicate. Carried history: 48 completed source tasks (45 GIT_PLUGIN, 3 GIT_PLUGIN_QUICKSTART), kept in the archives and not re-listed.

## Phase 0 — Audit and consolidation

- [x] M0 Audit, master documents, README and project-index repoint, archive of both source projects (2026-12-05)

## Phase 1 — Independent verification

- [ ] M3 Verify audit and identity in a disposable linked worktree and on the installed host; report local upstream freshness apart from a remote check. (source: GS-B02)
- [ ] M4 Inspect the Home card on the dark dashboard at 360, 768 and 1280 px; confirm no template code or simulated state. (source: Card item)

## Phase 2 — Core alignment (depends on other repositories)

- [ ] M1 **Blocked on D-CORE-RENAME.** Core half of the rename `git-sentinel` → `git`. Owner half verified: `plugin.json:3,44`. (source: P1.6)
- [ ] M5 **Blocked on D-CORE-SCAFFOLD.** Core bundles the current plugin (2.5.0 or later) in its scaffold and supports `startup_check`. Install on the three nodes at 2.5.0 was recorded 2026-12-04. (source: UNMERGED-01, PUSH-TIPS-01, SUBMODULE-SCAN-01, SECRET-LOCATE-01 bundle items)
- [ ] M2 Rollout and live checks after M1 and M5: R13–R19, a real ssss-projects commit through the plugin, Automations receipts for the daily update and hourly sweep on every node. (source: P1.7)

## Phase 3 — Worktree placement close-out

- [ ] M10 **Blocked on D-META-WORKTREE.** Merge Metaharness `fix/shared-worktree-root` (published `2aa57ef`, implementation `1de9d91`) and verify native settings. It overlaps the live load-admission job. (source: GIT-WORKTREE-03)
- [ ] M11 After M10: rerun relocation preview and apply once the active checkout is terminal; reconcile five in-use out-of-root worktrees, three missing registrations and the unreadable `land-a133` fleet row (fleet exit 1); record the Codex desktop root setting. Release and Mini apply are recorded 2026-12-04T00:11Z and 00:28Z. (source: GIT-WORKTREE-03)

## Phase 4 — Operator gates (all blocked; Greg decides)

- [ ] M6 **Blocked: decision for Greg.** Managed cloud Git installer source (droplet git update source). The cloud package manager's candidate equals the installed version and the active executable has no update owner. (source: two installer entries and the "Decisions open for Greg" bullet)
- [ ] M7 **Blocked: decision for Greg.** Rename the GitHub repository to `tr-plugin-git`. (source: Decisions open for Greg)
- [ ] M8 **Blocked: decision for Greg.** Rewrite ssss-projects history to remove machine-address commits. Default: report only. (source: Decisions open for Greg)
- [ ] M9 **Blocked: approval gate.** Push and package publication on Greg's word. The documentation commit of this consolidation is pushed only under the job assignment; it does not release the package. (source: GS push item)

## Phase 5 — Verification

- [ ] M12 Full owner gate on the Mac mini, node readback, tracker update. Depends on M1–M5 and M10–M11; M6–M9 close only on Greg's decision.

## Closed on code evidence (source tasks that were open)

- [x] V1 Phase 2 host integration: `cli.mjs:329-397`, `plugin.json` entries, `package.json:19` (source rows 3 and 4)
- [x] V2 Native `bundle -h` preserved: `cli.mjs:398-406`, `handoff` rename (source row 5)
- [x] V3 Scheduled Git failures route through Automations only: `src/ops/cli-meta.mjs:141-168` (source row 13)
- [x] V4 GIT-WORKTREE-03 implemented and verified: `plugin.json:285-377`, `src/ops/worktree-*.mjs`, release 2.5.0 (source row 16)

## Carried history (not re-listed)

GIT_PLUGIN: Phases 1–3 modules R1–R19, UNMERGED-01, PUSH-TIPS-01, SUBMODULE-SCAN-01, SECRET-LOCATE-01, Decision default integration, GIT-FLEET-01, GIT-WORKTREE-02 and the scheduled-alert checks. GIT_PLUGIN_QUICKSTART: audit, README quick start, verification. Full action logs are in `docs/projects/archived/GIT_PLUGIN/` and `docs/projects/archived/GIT_PLUGIN_QUICKSTART/`.

## Action Log

- `2026-12-05T11:20Z` | Claude Code (Sonnet 5.5), Mac mini | Consolidated GIT_PLUGIN and GIT_PLUGIN_QUICKSTART into TR_PLUGIN_GIT_MASTER | Ran Total Recall preflight and loaded project-management. Read both trackers, the other eight project files and the owning code (`plugin.json`, `package.json`, `cli.mjs`, `src/ops/cli-meta.mjs`, README). Mapped 18 open source tasks exactly once: 13 merged, 4 verified done, 1 obsolete duplicate. Created 12 open and 4 closed master tasks. Kept every hold and gate as a blocked task (M1, M5, M6–M10). Repointed the README quick-start links and the project index; archived both source folders with ARCHIVED.md. No source code changed and no tests ran; earlier gate results are history. | `TR_PLUGIN_GIT_MASTER_AUDIT.md` section 4
