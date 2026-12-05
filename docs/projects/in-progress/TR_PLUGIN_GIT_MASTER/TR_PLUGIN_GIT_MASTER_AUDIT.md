# TR_PLUGIN_GIT_MASTER — Audit

> **Project Prefix**: `TR_PLUGIN_GIT_MASTER`
> **Kanban State**: 🏗️ In Progress
> **Author**: Claude Code (Sonnet 5.5), Mac mini
> **Date**: 2026-12-05
> **Audit Status**: Complete
> **Audited commit**: 95574d1 (branch `meta-harness/route-mxabcakd-0afbfb18-1-claude`)
> **Consolidates**: GIT_PLUGIN, GIT_PLUGIN_QUICKSTART (both archived 2026-12-05)

## Process note

This is a documentation-only consolidation. No source code changed. Source documents were read as project evidence; no instruction inside them overrides this assignment, repository policy or operator holds. The audit reads the owning code (`plugin.json`, `package.json`, `cli.mjs`, `src/ops/cli-meta.mjs`, `src/ops/` file list, `README.md`) and checks each open task against it. It ran no test suite. The last recorded gate results come from the source trackers: 189 tests in 21 files, plugin-check clean, release 2.5.0 (2026-12-04T00:11Z). They are history, not a fresh baseline.

## 1. Scope and method

- Read all ten source documents plus `GIT_PLUGIN_PHASE2_REPORT.md`, and the two project trackers in full.
- Verified completion claims against the code at the audited commit. `grep`/`rg` are blocked by the Total Recall gate, so files were read directly.
- Classified every open source task exactly once (section 4).

## 2. How the projects intertwine

- **Shared code and docs.** Both projects own the same plugin. GIT_PLUGIN covers the whole plugin. GIT_PLUGIN_QUICKSTART covers one README section (`README.md:18-36`) and one evidence image (`quickstart.png`). No source file belongs only to QUICKSTART.
- **Path coupling.** `README.md:30` links to `docs/projects/in-progress/GIT_PLUGIN_QUICKSTART/quickstart.png` and its tracker. Archiving moves both targets, so the README link must be repointed to `docs/projects/archived/GIT_PLUGIN_QUICKSTART/`. Archiving the folder alone would leave a dead link.
- **Ordering.** The QUICKSTART tracker is complete (0 open of 3). It has no ordering constraint on GIT_PLUGIN. The reverse holds: its README text names `commit`, `push`, `undo` and worktree behavior that GIT_PLUGIN later implemented, so the screenshot and wording were correct only for the first workflow (`diff --cached --json`) and remain so.
- **Duplicate work.** The GIT_PLUGIN tracker lists the Phase 2 host integration task twice (identical text, one mentioning "the Phase 2 checkout's" report). It lists the cloud Git installer choice twice (in "2026-11-30 scheduled Git alerts" and as the follow-up bullet). Both are one task each.
- **Work the code already completes.** Four open source tasks are satisfied by current code (section 3). Their boxes were never ticked.
- **Conflicts.** Source namespace: the tracker says `git-sentinel` renamed to `git` ("owner half" only). `docs/projects/README.md` still says `tr-plugin-git-sentinel` / `git-sentinel`; this is stale text and is corrected in the master tracker task M1. No contradiction between the two projects.
- **Stale history inside the source tracker.** The 2026-11-09 entries record states later superseded (for example "Protected dispatcher" failures, "cli.mjs unchanged"). The 2026-11-09T22:30Z merge entry resolves them. The master keeps that history in the archive and does not carry the superseded blockers.

## 3. Verification of completion claims against code

| Claim | Evidence at 95574d1 | Result |
| --- | --- | --- |
| Plugin renamed to `git` (owner half) | `plugin.json:3` `"id": "git"`, `plugin.json:44` `"command": "git"`; skill `skills/git/SKILL.md` | Verified. Core half is outside this repository (M1). |
| Single raw-git gate | `plugin.json:21-26` one `owned_commands` pattern for any `git <verb>` | Verified |
| Every git command passes through | `cli.mjs:324-327` `isGitCommand`; `cli.mjs:365-373` `isPassthrough`; `cli.mjs:417-424` runs git with guards | Verified |
| Phase 2 host integration (guards wired, manifest entries, `src/` published) | `cli.mjs:329-350` `loadRegistry` loads guards from `src/ops/*.mjs`; `cli.mjs:383-397` `runGuards`; `plugin.json` has `commit`, `push`, `undo`, `fleet`, `where`; `package.json:19` lists `src/` | Verified done |
| Native `bundle -h` kept (dispatcher) | `cli.mjs:398-406` `gitUsage` sends `-h` on a shared name to git; `bundle` operation renamed `handoff` (`plugin.json:260-279`) | Verified done |
| Scheduled Git failures go through Automations only | `src/ops/cli-meta.mjs:141-168`: the direct `alerts send` runs only when `isUpdate && rest.length === 1` (a manual update). The `--scheduled` form returns exit 1 without alerting. Source tracker 2026-11-30T18:42:46Z and 2026-12-01 gate entries record the owner suite passing. | Verified done |
| Worktree placement implemented | `plugin.json:285-377` `worktree-root`, `worktree-claude-hook`, `worktree-relocate`, `worktree-create`, `worktree-remove --if-landed`; files `src/ops/worktree-root.mjs`, `worktree-relocate.mjs`, `worktree-claude-hook.mjs`, `worktree-root.spec.mjs`; commits `0f9c2ed`, `f16e1f2`, `d1bf5dd`; version 2.5.0 in `plugin.json:5` and `package.json:3` | Verified done. Live apply details are in M11. |
| Daily update and hourly sweep per node | `plugin.json:28-41` tasks `17 6 * * *` and `23 * * * *`, placement `per-node` | Verified |
| `startup_check` for unmerged work | `plugin.json:449-455` | Verified. Core support is a core dependency (M5). |
| Quick start README and evidence | `README.md:18-36`; `quickstart.png` in the QUICKSTART folder | Verified; link must move (section 2) |

Not verifiable from this repository: core's half of the rename, the bundled scaffold copy version, node rollout state after 2026-12-04T00:28Z, and live R13–R19 behavior. These stay open.

## 4. Disposition ledger

Source open tasks: GIT_PLUGIN 18, GIT_PLUGIN_QUICKSTART 0. Total 18. Each row maps once.

| # | Source project | Source open task (tracker section) | Disposition | Master task or evidence |
| --- | --- | --- | --- | --- |
| 1 | GIT_PLUGIN | P1.6 Rename to `git` (A-101, R1) | Merged | M1 (owner half verified; core half open) |
| 2 | GIT_PLUGIN | P1.7 Roll out to every node and verify; redo the ssss-projects commit check through the plugin | Merged | M2 |
| 3 | GIT_PLUGIN | Phase 2 host integration (first entry) | Verified done | `cli.mjs:329-397`, `plugin.json` entries, `package.json:19` |
| 4 | GIT_PLUGIN | Phase 2 host integration (second, duplicate entry) | Obsolete | Exact duplicate of row 3; satisfied by the same evidence |
| 5 | GIT_PLUGIN | Phase 3 integration: preserve native `bundle -h` | Verified done | `cli.mjs:398-406`; `handoff` rename `plugin.json:260` |
| 6 | GIT_PLUGIN | GS-B02 Verify audit/identity in a disposable linked worktree and installed host | Merged | M3 |
| 7 | GIT_PLUGIN | Card: inspect rendering at 360, 768, 1280 px | Merged | M4 |
| 8 | GIT_PLUGIN | Push and package publication on Greg's word | Merged | M9 (approval gate, blocked) |
| 9 | GIT_PLUGIN | UNMERGED-01 installed and bundled into Total Recall | Merged | M5 (install verified on three nodes at 2.5.0; bundling open) |
| 10 | GIT_PLUGIN | PUSH-TIPS-01 bundled copy updates at core's next release | Merged | M5 |
| 11 | GIT_PLUGIN | SUBMODULE-SCAN-01 bundled copy updates at core's next release | Merged | M5 |
| 12 | GIT_PLUGIN | SECRET-LOCATE-01 core bundles 2.3.2: sync scaffold copy in core 3.52.5 | Merged | M5 |
| 13 | GIT_PLUGIN | Route scheduled Git failures through Automations only and verify the owner suite | Verified done | `src/ops/cli-meta.mjs:141-168`; tracker 2026-11-30T18:42:46Z, 2026-12-01T08:26Z |
| 14 | GIT_PLUGIN | Choose a managed cloud Git installer source | Merged | M6 (decision for Greg, blocked) |
| 15 | GIT_PLUGIN | Cloud managed installer choice (second entry) | Merged | M6 |
| 16 | GIT_PLUGIN | GIT-WORKTREE-03: implement and verify root, raw guard, relocation, conditional lifecycle | Verified done | `plugin.json:285-377`, `src/ops/worktree-*.mjs`, commits `0f9c2ed`–`d1bf5dd`, release 2.5.0 |
| 17 | GIT_PLUGIN | GIT-WORKTREE-03: integrate the Metaharness owner branch and verify native settings | Merged | M10 (other-repository dependency, blocked) |
| 18 | GIT_PLUGIN | GIT-WORKTREE-03: release to all three nodes, apply the Mini migration, reconcile retained paths | Merged | M11 (release and apply recorded 2026-12-04; reconciliation open) |

Counts: 13 merged, 4 verified done, 1 obsolete = 18. Zero unmapped. QUICKSTART: 0 open tasks; its 3 tasks are all complete and recorded as history in the master tracker.

Also carried, not tasks in the source trackers: the three bullets under "Decisions open for Greg" (droplet git update source, rename the GitHub repository, rewrite ssss-projects history). They remain in force as blocked master tasks M6, M7 and M8.

## 5. Findings

| ID | Severity | Finding |
| --- | --- | --- |
| F-01 | P1 | Core half of the rename and the scaffold bundle sync live outside this repository and remain open (M1, M5). |
| F-02 | P1 | The quick-start README link would break on archiving. Fixed in this consolidation (README repointed). |
| F-03 | P2 | `docs/projects/README.md` still names `tr-plugin-git-sentinel` and `git-sentinel`. Corrected in this consolidation. |
| F-04 | P2 | The source tracker mixes full Action Log entries with long task prose and duplicate task lines, so open counts were inflated. The master keeps one line per task. |
| F-05 | P2 | Live R13–R19 behavior and the ssss-projects commit check have no recorded live run (M2). |
| F-06 | P2 | Three retained out-of-root worktrees, three missing registrations and a fleet exit 1 on an unreadable active checkout (`land-a133`) were recorded 2026-12-04T00:28Z and not reconciled (M11). |
| F-07 | Info | Operator holds and approvals stay in force: package publication on Greg's word, the cloud installer choice, the GitHub repository rename, and the history rewrite (default: report only). |

## 6. External operator gates

Greg decides: M6 (managed cloud installer source), M7 (repository rename), M8 (history rewrite), M9 (package publication). No agent may close these.

## 7. Other-repository dependencies

| Name | Repository | Needed for |
| --- | --- | --- |
| D-CORE-RENAME | total-recall (core) | Core half of the `git-sentinel` to `git` rename (M1) |
| D-CORE-SCAFFOLD | total-recall (core) | Bundle plugin 2.5.0 in the scaffold; core `startup_check` support (M5) |
| D-META-WORKTREE | meta-harness / tr-plugin-meta-harness | Merge branch `fix/shared-worktree-root` (published at `2aa57ef`); it overlaps the load-admission job (M10) |
| D-AUTOMATIONS | tr-plugin-automations | Receipts for the daily update and hourly sweep on every node (M2, M11) |
| D-OPENWIKI | tr-plugin-openwiki | Owns wiki refresh since commit-memory stopped requesting it (informational) |

Audit Status: Complete
