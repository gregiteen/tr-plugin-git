# GIT_PLUGIN — Project Tracker

> **Project Prefix**: `GIT_PLUGIN`
> **Kanban State**: 🏗️ In Progress
> **Author**: Claude Code (Opus 5.5), Mac mini
> **Date**: 2026-11-09
> **Based on audit**: GIT_PLUGIN_AUDIT.md (Complete)
> **Predecessor**: GIT_SENTINEL_CARD (archived 2026-11-09; open items transferred below)

## Phase 1
- [ ] P1.1 Commit as checked passthrough (A-003, R4)
- [ ] P1.2 Passthrough of every git command (A-102, R2)
- [ ] P1.3 Sign-in through the auth store (A-103, A-105, R5)
- [ ] P1.4 Git CLI metadata and updates on every node (A-104, R6, R7)
- [ ] P1.5 Gate claims all raw git (R3)
- [ ] P1.6 Rename to `git` (A-101, R1)
- [ ] P1.7 Roll out to every node and verify; redo the ssss-projects commit check through the plugin

## Phase 2
- [x] R8 Secret firewall module and specs
- [x] R9 Undo module and specs
- [x] R10 Force-push guard module and specs
- [x] R11 Commit and push rules module and specs
- [x] R12 Fleet and where module and specs
- [ ] Phase 2 host integration: wire the checked commit path to the guards or `checkedCommit`; add manifest entries and README sections from the Phase 2 checkout's GIT_PLUGIN_PHASE2_REPORT.md; include `src/` in published files. Shared files belong to the coordinating agent.

## Phase 3
- [x] R13 why module and specs
- [x] R14 session-grouped commits module and specs
- [x] R15 intent messages module and specs
- [x] R16 memory on commit guard and specs
- [x] R17 agent bisect module and specs
- [x] R18 conflict help module and specs
- [x] R19 hand-off bundle module and specs
- [ ] Phase 3 integration: preserve native `bundle -h` in the CLI dispatcher. The protected CLI test expects status 129. The feature registry returns status 0. The requested seven modules cannot change this dispatch path. Approval for a narrow CLI change was requested.

Phase 3 module specs pass. The project remains in progress until the full suite passes. The existing checked `commit -m` path does not run registry guards. P1.1 must connect that path to the guards. The installed code-quality plugin has no `check` command. R17 verifies the requested command contract with a stub and refuses an unavailable live gate. The current OpenWiki CLI has no queue verb. R16 sends a refresh request through its existing `refresh --repo <path> --apply --json` command and records requested, failed or skipped status.

## Transferred from GIT_SENTINEL_CARD
- [ ] GS-B02. Verify audit/identity in a disposable linked worktree and the installed host; keep local upstream freshness distinct from a remote check.
- [ ] Card: inspect rendering on the dark dashboard at 360px, 768px and 1280px; confirm no template code or simulated state.
- [ ] Push and package publication on Greg's word.
(The predecessor's `diff --patch` and `worktree` items were done in 1.1.4 per its action log, 2026-11-05T23:48Z; GS-C01 is P1.1 here.)

## Decisions open for Greg
- Droplet git update source (Ubuntu 25.10 apt has no newer git).
- Rename the GitHub repository to `tr-plugin-git`.
- Rewrite ssss-projects history to remove machine-address commits (default: report only).

## Action Log
- `2026-11-09T17:10Z` — Claude Code, Mac mini. Committed `ssss-projects` with raw `git commit` because git-sentinel had no commit operation; Greg flagged it. Recorded A-003/GS-C01 in GIT_SENTINEL_CARD; added `commitChanges`, the `commit` subcommand and a `git commit` gate claim; 4 specs; `npx vitest run` 17/17.
- `2026-11-09T17:15Z` — Saved global rules invariants-45e4311a (plugin `git`, every command, auth sign-in) and invariants-5a8e113b (git CLI metadata and updates on every node; corrected from per-command to CLI-level on Greg's clarification).
- `2026-11-09T17:20Z` — Audit: git 2.52.0 lists 170 commands; read git-scm gitcredentials and git-credential docs; `github_token` verified live (HTTP 200, gregiteen, repo/workflow/read:org/gist, value not printed); node sign-in: Mac mini gh helper + osxkeychain, droplet `store` with `/root/.git-credentials`, MacBook none; git versions 2.52.0 / 2.51.0 / 2.39.2 against upstream v2.56.0 (`git ls-remote --tags` on git/git); listed every `git-sentinel` reference in core, memory and registry. Wrote AUDIT, PRD, ARCHITECTURE, DEVELOPMENT_PLAN, this tracker.
- `2026-11-09T19:28Z` — Codex, Phase 3 checkout. Read cli.mjs, cli.spec.mjs and all five GIT_PLUGIN plan files. Used Total Recall plugin info and owner help for git-sentinel, decision, OpenWiki, SSSS, tasks and code-quality. Read native PluginStateStore and the Stripe nativeLedger adapter. Read SSSS bundle and decision contracts. Checked official Git bisect and bundle documentation. Startup check found a running daemon and available SSSS tooling. It reported server-process-unverified. No shared runtime configuration changed.
- `2026-11-09T19:35Z` — Codex. Added seven modules and adjacent specs under src/ops. Added shared context and fixture helpers under src/lib. Extended vitest.config.mjs to include src/ops specs. All Total Recall calls use spawnSync without a shell. Fixtures use a temporary CLI stub and native SSSS state. Fixture git calls use total-recall git-sentinel.
- `2026-11-09T19:37Z` — Codex. First suite runs found a fixture package export error, subprocess test timeouts and path aliases in session records. Fixed those errors. The seven feature suites then passed 20 tests. The protected CLI suite exposed the native bundle help conflict. Requested approval for a narrow CLI fix. Did not change cli.mjs or cli.spec.mjs.
- `2026-11-09T19:42Z` — Codex. Added checks for existing bisect sessions, runner cleanup, conflict races, current session attribution, hunk position shifts, native bundle verbs and the requested branch's tracker. Ran npx vitest run in this checkout: 9 files, 42 tests passed, 1 test failed. All 23 Phase 3 specs passed. The sole failure is cli.spec.mjs:88, native bundle -h status 0 versus 129. total-recall git-sentinel diff --check passed. Ticked only Phase 3 module items and left the integration gate open. Updated this tracker and its explicitly requested absolute owner copy. No commit or push was made in this checkout.
- `2026-11-09T19:44Z` — Codex. Added tracker IDs with letter prefixes such as GS-C01 to commit intent and message matching. Re-ran npx vitest run: all 23 Phase 3 specs passed; full suite 42/43, with the same protected bundle help failure. Removed 20 empty fixtures left by the first fixture setup failure. Verified that cli.mjs, cli.spec.mjs, plugin.json, package.json and README.md have no changes. No owned test process remains running.
- `2026-11-09T19:30Z` — Codex, Phase 2 checkout. Read cli.mjs, cli.spec.mjs, the five project records, auth and mesh CLI contracts, PluginStateStore and the Stripe nativeLedger adapter. Checked official Git push, stash and gh visibility references. Used Total Recall context, plugin info, startup check and project memory. Shared readiness reported server-process-unverified; the daemon and SSSS tooling were available. No shared runtime configuration changed.
- `2026-11-09T19:37Z` — Codex, Phase 2 checkout. Added five feature modules and adjacent specs under src/ops, a shared adapter, fixture service commands and test setup. Extended Vitest discovery. Fixed fixture package-root resolution and macOS path aliases. A commit feature-operation bridge broke the protected native help test. Kept the shared CLI unchanged and exported checkedCommit for the coordinating agent. The suite passed 50 tests.
- `2026-11-09T19:42Z` — Codex, Phase 2 checkout. Added prospective commit indexes, stale-lease rejection, safe argument parsing, registry validation and a real CLI guard spec. Undo saves untracked and ignored files, pins snapshot objects and restores the stash stack. Visibility stores only a URL fingerprint. The focused run passed 34 tests after a fixture correction. Fixtures use a temporary CLI stub and real native SSSS state. No real credential or host configuration changed.
- `2026-11-09T19:45Z` — Codex, Phase 2 checkout. Final npx vitest run: 7 files, 57 tests passed, exit 0, 41.42 seconds. total-recall git-sentinel diff --check passed. Added GIT_PLUGIN_PHASE2_REPORT.md with manifest entries, README sections and host/package integration limits. Ticked only Phase 2 module items and left shared host integration open. Updated this absolute tracker and the checkout tracker. No commit or push was made. No owned test process remains running.
