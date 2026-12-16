# GIT_PLUGIN — Project Tracker

> **Project Prefix**: `GIT_PLUGIN`
> **Kanban State**: 🏗️ In Progress
> **Author**: Claude Code (Opus 5.5), Mac mini
> **Date**: 2026-11-09
> **Based on audit**: GIT_PLUGIN_AUDIT.md (Complete)
> **Predecessor**: GIT_SENTINEL_CARD (archived 2026-11-09; open items transferred below)

## GIT-SCHED-01 follow-up — December 5 cloud updater source

- [ ] **GIT-SCHED-01 cloud follow-up.** Identify the scheduled binary owner and verify an accurate cloud receipt after fixing source detection or classifying the binary as unmanaged.

## Phase 1
- [x] P1.1 Commit as checked passthrough (A-003, R4). Module complete; 13 module specs pass. Protected dispatcher and legacy-spec blockers remain below.
- [x] P1.2 Passthrough of every git command (A-102, R2)
- [x] P1.3 Sign-in through the auth store (A-103, A-105, R5). Module complete; 21 module specs pass. Live node checks remain P1.7.
- [x] P1.4 Git CLI metadata and updates on every node (A-104, R6, R7). Module complete; 13 module specs pass. Manifest task and live node checks await manual integration and P1.7.
- [x] P1.5 Gate claims all raw git (R3)
- [ ] P1.6 Rename to `git` (A-101, R1)
- [ ] P1.7 Roll out to every node and verify; redo the ssss-projects commit check through the plugin

## Phase 2
- [x] R8 Secret firewall module and specs
- [x] R9 Undo module and specs
- [x] R10 Force-push guard module and specs
- [x] R11 Commit and push rules module and specs
- [x] R12 Fleet and where module and specs
- [ ] Phase 2 host integration: wire the checked commit path to the guards or `checkedCommit`; add manifest entries and README sections from the Phase 2 checkout's GIT_PLUGIN_PHASE2_REPORT.md; include `src/` in published files. Shared files belong to the coordinating agent.
- [ ] Phase 2 host integration: wire the checked commit path to the guards or `checkedCommit`; add manifest entries and README sections from GIT_PLUGIN_PHASE2_REPORT.md; include `src/` in published files. Shared files belong to the coordinating agent.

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

## Phase 1 module verification and integration limits
- Checkout: the Metaharness worktree for this task. Implementation and tracker edits stay in this checkout. The absolute owner plan was read; its separate working tree was not changed.
- New modules: `src/ops/commit.mjs`, `src/ops/auth.mjs`, `src/ops/cli-meta.mjs`. Specs are next to each module. `src/lib/runtime.mjs` loads core's native PluginStateStore and invokes Total Recall without a shell. `src/lib/spec-support.mjs` supplies isolated test fixtures.
- `npx vitest run src/ops/commit.spec.mjs src/ops/auth.spec.mjs src/ops/cli-meta.spec.mjs`: 3 files and 47 tests pass, exit 0, 2026-11-09T19:41Z, Mac mini.
- `npx vitest run`: 4 files pass and 1 fails; 62 tests pass and 5 fail, exit 1, 2026-11-09T19:39Z, Mac mini. The suite is not green.
- Four failures are the protected legacy commit specs. They expect JSON output and plugin staging of untracked paths. R4 now uses Git output and Git staging semantics. The fifth failure is the protected dispatcher: `commit -h` returns plugin help with status 0 instead of Git help with status 129. Its generic help and `--json` filtering also prevent exact forwarding of those argument values. The modules cannot fix that dispatcher behavior.
- `cli.mjs`, `cli.spec.mjs`, `plugin.json`, `package.json`, and `README.md` remain unchanged. Add the requested manifest entries and README sections by hand. Add `src/` to the package files list before packaging. Add the daily `cli update --scheduled` manifest task with schedule `17 6 * * *` and placement `per-node`.
- The helper command, state owner, and mesh command use the installed `git-sentinel` namespace. Change these references together during P1.6.
- No real auth setup, Git update, commit in this checkout, push, or fleet rollout ran. Tests use isolated HOME/config/state and a stub Total Recall executable. Git commits exist only in disposable test repositories.
- Auth status distinguishes a remote read from verified sign-in. A secret-free probe receipt proves Git requested the mapped auth-store credential. Setup keeps plaintext if Git reads the remote anonymously. No credential value enters state or diagnostics.
- The local Total Recall readiness check reported `server-process-unverified`, with daemon running and SSSS available. The alerts catalog advertises a command, but `plugin info alerts` reports that the alerts plugin is not installed. Update-failure alert dispatch is covered with a stub; live delivery is not verified.
- Official references checked: [gitcredentials](https://git-scm.com/docs/gitcredentials), [git-credential](https://git-scm.com/docs/git-credential), [git-commit](https://git-scm.com/docs/git-commit), [git-ls-remote](https://git-scm.com/docs/git-ls-remote), [Homebrew](https://docs.brew.sh/Manpage), and [apt-get](https://manpages.debian.org/bookworm/apt/apt-get.8.en.html).

## Action Log
- `2026-11-09T19:30Z` — Codex, Phase 2. Read the CLI and its specs, the five project records, the auth CLI, mesh CLI and native PluginStateStore. Checked git push, stash and gh visibility documentation. Plan: five feature modules and adjacent specs, shared adapters, isolated service fixtures, test discovery, and a manifest/README handoff. Found checked commits bypass guards. The rules module will bridge that path. Shared readiness reports server-process-unverified; tests use isolated adapters. No commit or shared CLI edit.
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
- `2026-11-09T19:28Z` — Codex. Read the whole CLI, CLI spec, and absolute owner GIT_PLUGIN five-file plan. Used Total Recall help, plugin info, startup check, mesh help, and auth secret help. Read native PluginStateStore and Stripe's nativeLedger integration. Checked official Git and installer documentation. No preflight receipt was rewritten. Shared readiness reported an unverified server process.
- `2026-11-09T19:33Z` — Codex, P1.1/P1.3/P1.4. Added the three operation modules, the runtime helper, and test fixture support in this checkout. Preserved the protected integration files. Added `src` to Vitest discovery. Implemented native commit forwarding, auth helper injection and protocol handling, setup verification/rollback, per-node SSSS metadata, upstream caching, mesh reads, and installer updates. No real setup or update ran.
- `2026-11-09T19:36Z` — Codex, verification. Ran module specs. Fixed gh helper recognition and canonical Homebrew prefix comparison after failing specs exposed those defects. Reran auth and metadata specs: 32 tests passed, exit 0. Commit specs had passed 13 tests, exit 0.
- `2026-11-09T19:37Z` — Codex, full-suite check. The legacy missing-message test opened an editor in its disposable repository. Verified the editor's cwd, terminated that owned editor, and inspected the actual test result. Reran with a test-process editor setting. Five protected CLI/spec failures remained. Added `GIT_EDITOR=true` to Vitest's test environment so later suite runs finish without an editor.
- `2026-11-09T19:39Z` — Codex, auth verification. Added secret-free credential-use proof so an anonymous remote read cannot authorize plaintext removal. Added two specs. Auth specs: 21 passed, exit 0. Full `npx vitest run`: 62 passed, 5 failed, exit 1. Recorded the protected-file conflicts and the missing alerts installation.
- `2026-11-09T19:41Z` — Codex, final verification and tracking. Ran all three module specs after the final auth change: 47 passed in 3 files, exit 0. `total-recall git-sentinel diff --check` passed. Ticked only P1.1, P1.3, and P1.4 for module completion. Recorded manual manifest, README, packaging, dispatcher, legacy-spec, and rollout work above. No jobs remain from these test runs. No commit was made in this checkout.
- `2026-11-09T19:37Z` — Codex, Phase 2. Added five feature modules, adjacent specs, a shared adapter, fixture service commands and test setup. Extended Vitest discovery. Initial run found a fixture package export error; fixed package-root resolution. The next run found the protected commit help conflict and macOS path aliases. Kept the shared CLI unchanged, exported a checked-commit adapter, and fixed fixture paths. The suite passed 50 tests.
- `2026-11-09T19:42Z` — Codex, Phase 2. Added private prospective indexes for commit flags and paths, stale-lease rejection, value-safe argument parsing, conservative registry validation and a real CLI guard spec. Undo saves untracked and ignored files, pins snapshot objects and restores the stash stack. Visibility stores only a URL fingerprint. The focused run passed 34 tests after fixing a prefixed-command fixture stub. No real credential or machine configuration changed.
- `2026-11-09T19:45Z` — Codex, Phase 2. Final npx vitest run: 7 files, 57 tests passed, exit 0, 41.42 seconds. total-recall git-sentinel diff --check passed. Added GIT_PLUGIN_PHASE2_REPORT.md with manifest entries, README sections, source references and checked-commit/package integration limits. Ticked only Phase 2 module items. The shared host integration remains open. Updated the requested absolute owner tracker without changing other agents' records. No commit or push was made. No owned test process remains running.
- `2026-11-09T22:30Z` — Claude Code (Opus 5.5), Mac mini. Merged the Phase 1, 2 and 3 jobs. Integration: guards run before plugin operations; `-h` on a shared name is git's usage; `bundle` renamed `handoff`; old built-in commit and its specs removed (R4 replaces them); Phase 2 adapter removed; Phase 3 fixture runs this checkout and uses plain git for setup. Renamed in this repository to `git` (P1.6 owner half), manifest written by hand (all operations, single raw-git gate, daily `cli update` task), README rewritten, `src/` published. `npx vitest run` 124/124. Open: core half of the rename, P1.7 rollout, R13–R19 live checks.

## UNMERGED-01 — Unmerged branches and worktrees (2026-11-12)

- [x] `unmerged` op, `fleet` count, registered non-repositories, firewall cause; README; manifest 2.1.0 with `startup_check`
- [x] `npm test` 138/138
- [ ] Installed into the shared folder and bundled into Total Recall (core `startup_check` support lands with it)

- `2026-11-12T20:40Z` — Claude Code (Opus 5.5), Mac mini. UNMERGED-01 implemented in this repository: `src/ops/unmerged.mjs` with specs, fleet unmerged count and `registeredPathState`, firewall `scanFailure`, test stub mode `GIT_PLUGIN_TEST_AUTH_INACTIVE`, manifest `unmerged` subcommand and `startup_check`, README section, version 2.1.0. `npm test` 19 files, 138 tests passed. Real run against `~/github/total-recall`: `codex/plugin-workspaces` (+4), `production` (+94), one stale worktree record; `--registered` 7 s, 47 items in about 37 repositories. Dependencies were missing here (no node_modules); `tr-preflight --ack` installed them. The automatic pin change in package.json and package-lock.json (total-recall-brain 3.45.0) is not part of this commit. No push.
- `2026-11-12T20:43Z` — Claude Code (Opus 5.5), Mac mini. Found while committing: every commit printed "Commit saved. OpenWiki refresh failed." The commit-memory guard ran `openwiki refresh --apply` synchronously under a 30 s limit; a due refresh takes about 3 minutes (184 s measured by hand on this repository, exit 0). The limit killed only the CLI, the generator finished on its own, and the ledger recorded "failed". Commits also waited 30 s. Fixed in `commit-memory.mjs`: `requestWikiRefresh` starts the refresh detached and records "requested" with the outcome file; OpenWiki keeps its 6-hour throttle, its 30-minute limit and its receipt. Spec added; `npm test` green.
- `2026-11-12T22:10Z` — Claude Code (Opus 5.5), Mac mini. Landed the plugin Home work (2.2.0): Home `tr-git-home`, blocks owned by `git`, unmerged-work block; undo guard snapshots conflicted merges (d1fd8f6); post-commit wiki refresh only on the default branch (4bba2a4); firewall comment names no private repository (cd7010a); Home and blocks say Git (a799eab). 143/143 against the new core. Installed and bundled into Total Recall. Not pushed: see the Total Recall tracker (cloud deploy pending).
- `2026-11-14T10:20Z` — Claude Code (Opus 5.5), Mac mini. Greg approved fixing the OpenWiki setup after measuring that automatic version-pin commits in about 40 repositories per Total Recall release each started a paid wiki refresh through this guard. `commit-memory` no longer requests or probes OpenWiki (`requestWikiRefresh` and the `openwiki` ledger field removed); the commit ledger and decision memory are unchanged. OpenWiki now refreshes only from its nightly selected-node task (tr-plugin-openwiki REFRESH-COST-02). Version 2.3.0. `npm test` 19 files, 142 tests passed. Installed on the Mac mini; the bundled copy in total-recall's scaffold updates at its next release.

## PUSH-TIPS-01 — Workflow rule checks pushed tips, not history (2026-11-28)

Audit: `checkRules` (`src/ops/rules.mjs`) refuses a push when any outgoing commit's tree has `.github/workflows/`. GitHub reads workflow files only from the commit a ref points to, so history cannot trigger Actions. A fork that merges an upstream which ships workflows and deletes them in the merge (gregiteen/dsh-private, 2026-11-28: 19 upstream commits with 25 workflow files, merge deletes them, tip has none) can never be pushed, and every upstream sync repeats it. The `docs/projects` public-repository rule must keep checking history, because history is what a public repository publishes.

- [x] `outgoingPush` returns the pushed tips with the commits; workflow rule checks only tip trees; history check kept when tips are unknown (fallback path); a tip the remote already has, pushed as a new ref, is checked too
- [x] Regression spec: history commit with workflows, tip without, is accepted; tip with workflows still refused; old commit with workflows pushed as a new ref refused. Fails on the old code (`expected { refuse } to be undefined`)
- [x] `npm test` 19 files, 143 tests passed; version 2.3.3
- [x] Installed in the shared folder (2.3.3, source path corrected from the old `tr-plugin-git-sentinel` folder); live check: the dsh-private push it had refused went through
- [ ] Bundled copy in total-recall's scaffold updates at core's next release

- `2026-11-28T23:32Z` — Claude Code (Opus 5.5), Mac mini. PUSH-TIPS-01 as above. Identity and `docs/projects` checks still read every outgoing commit. Includes the automatic `total-recall-brain` 3.51.2 dev pin the suite ran against.

## SUBMODULE-SCAN-01 — Secret firewall skips submodule entries (2026-11-29)

Audit: `checkSecrets` (`src/ops/secret-firewall.mjs`) reads every added or changed tree entry as a blob. A submodule entry (mode 160000) names a commit in another repository, so `cat-file blob` fails and the firewall refuses the push with "Cannot scan an outgoing object". Found pushing the pre-rewrite total-recall history backup (one commit adds a `knowledge-catalog` submodule). The commit path had the same failure through `git show :<path>`.

- [x] `changedBlobs` reads blob ids from `--raw -z` output and skips mode 160000; commit and push paths both use it
- [x] Regression spec: a staged and pushed submodule entry passes; a secret in a later commit is still refused
- [x] `npm test` 19 files, 144 tests passed; version 2.3.4
- [ ] Bundled copy in total-recall's scaffold updates at core's next release

- `2026-11-29T18:22Z` — Claude Code (Opus 5.5), Mac mini. SUBMODULE-SCAN-01 as above. Includes the automatic `total-recall-brain` 3.52.3 dev pin the suite ran against.

### SECRET-LOCATE-01 — a refusal says where the match is (2026-11-29)

- [x] Audit: a whole-repo docs commit was refused with only `Auth secret match: TELEGRAM_ALLOWED_USERS`; with search blocked the only way to find the file was committing subsets until one was refused.
- [x] Tests first in `src/ops/secret-firewall.spec.mjs` (file and line; several files and lines; push `path@commit:line`); old exact messages updated. Firewall 15/15, plugin suite 146/146.
- [x] `checkSecrets` keeps one batched scan for a clean commit; after a match it rescans each staged or outgoing file alone and halves its lines (at most 400 extra scans), and reports `KEY in path:line`. Values never enter the process; a commit's patch text is reported only for keys no file accounts for.
- [x] Released 2.3.5 (ba88591, tag v2.3.5); installed on the Mac mini, the droplet and the MacBook (each reports v2.3.5; `localhost` and `penguin` have no recorded mesh login). From the checkout it located TELEGRAM_ALLOWED_USERS at three lines of an archived audit in total-recall-projects, which were redacted and committed (5a25a12).
- [ ] Core bundles 2.3.2: sync the scaffold copy in core 3.52.5.

- `2026-11-29T19:34Z` — Claude Code (Opus 5.5), Mac mini. SECRET-LOCATE-01 as above, on Greg's "fix that please" / "fix it first". Commits with it the finished GIT_PLUGIN_QUICKSTART write-up (README quick start and its project folder), the regenerated openwiki pages, refreshed instruction surfaces and the automatic `total-recall-brain` 3.52.4 dev pin the suite ran against.

### 2026-11-30 scheduled Git alerts

- [x] Verify duplicate Telegram notices and their two sources.
- [ ] Route scheduled Git failures through Automations only and verify the owner suite.
- [ ] Choose a managed cloud Git installer source.

- `2026-11-30T18:25Z` | Codex | The Mini readback reported current Homebrew Git. The cloud readback reported an unmanaged executable. Confirmed the scheduled Git handler sent a direct alert before returning a failure to Automations.

- [x] Full owner gate passed. The Mini installed the alert ownership fix and its scheduled update command succeeded with zero releases behind.
- [ ] Cloud managed installer choice. The cloud package manager's candidate matched its installed version and the active executable has no update owner.

- `2026-11-30T18:42:46Z` | Codex | Scheduled Git failures now return one owner receipt for Automations on the Mini. Existing cloud installer decision remains open.
- `2026-12-01T08:26Z` | Codex | Fleet sweep preserved the scheduled failure receipt, owner test and dependency pin. The full owner gate passed on the Mini. The cloud Git installer choice remains open.

## Decision default integration

- [x] GIT-DEFAULT-1. Confirm the existing model-free Decision invocation and trace the missing error.
- [x] GIT-DEFAULT-2. Preserve recognized safe owner reasons and cover them with tests.
- [x] GIT-DEFAULT-3. Verify gates, live conflict preview and release installation.
- [x] GIT-DEFAULT-4. Verify every recognized Decision run reason is mapped and prove installed timeout reporting.

## GIT-FLEET-01 — Registered repository scans

- [x] Verify the live Core shape, installed failure, and Mesh exec exit contract.
- [x] Reproduce with focused regressions before the implementation.
- [x] Fix the shared reader and local and remote partial reports. Update version metadata and skill.
- [x] Verify the candidate with the live registry, whole owner suite and configured full gate.

## GIT-WORKTREE-02 — Eligible worktrees stay on disk

- [x] Audit live results, shared stash survival, storage ownership, operation markers and detached base.
- [x] Implement and verify ignored-path eligibility, stash reporting and operation-marker diagnostics.
- [x] Run focused and full tests and plugin-check. Record the integrated revision and release 2.4.1.
- [x] Verify the Mac mini, cloud and MacBook installs and the scheduled task.
- [x] Apply the sweep and reconcile per-worktree and disk evidence.

## GIT-WORKTREE-03 — Consolidate placement

- [ ] Implement and verify the Git root, raw guard, relocation and conditional lifecycle.
- [ ] Integrate the Metaharness owner branch and verify native settings.
- [ ] Release to all three nodes, apply the Mini migration, and reconcile every retained path.

### Wrapper help

- [x] Verified `--help` for diff, push and worktree without an executable Git. The full owner suite covered native passthrough.

### Action Log

- `2026-12-01T08:37Z` | Codex | Audited Decision integration | Confirmed the missing-model exit 2 is discarded by Git’s generic child error. The existing resolve command supplies no model. | `src/ops/resolve.mjs`, `src/lib/context.mjs`, `total-recall decision test --json`
- `2026-12-01T08:44Z` | Codex | Implemented and verified the Decision failure contract | Git maps recognized owner reason codes to safe text, ignores arbitrary output, and accepts valid exit-4 abstentions as manual proposals. The Mac mini full gate passed 148/148 tests across 19 files, and plugin-check passed. | `src/ops/resolve.spec.mjs`, `total-recall code-quality run --tier full`
- `2026-12-01T08:44Z` | Codex | Ran a real conflict proposal with the staged plugins | Exit 0, `greeting.txt` choice `manual`, confidence 0.99, `applied:false`. File SHA-256 and unmerged index entries matched before and after. The staged Decision status named `decision/default` with its key listed in Auth. | `total-recall git resolve --json`, `total-recall decision status --json`
- `2026-12-01T08:50Z` | Codex | Verified Git 2.3.6 from GitHub in the Mac mini shared plugin folder | Origin’s `main` and annotated `v2.3.6` tag resolve to `4fcbb2a4301ca572608fb03ae74fca8478453f71`. The clean staged release passed 148/148 tests with the pinned host. Installed code hashes match. A real conflict returned `manual` at 1.00 confidence with `applied:false`; file SHA-256 and unmerged index entries matched before and after. An isolated absent-profile run returned Decision exit 2 and Git exit 1 with the exact AI Models setup command. | `total-recall git ls-remote`, `total-recall plugin info git`, `total-recall git resolve --json`
- `2026-12-01T08:56Z` | Codex | Started GIT-DEFAULT-4 | Reproduced the generic Git error for a Decision timeout configuration failure in a temporary conflict. The plans specify a complete fixed-message mapping for Decision `run` codes and a secret-suppression test. | `src/ops/resolve.mjs`, installed CLI audit
- `2026-12-01T09:02Z` | Codex | Validated the staged Git 2.3.7 release | The clean source passed all 149 tests across 19 files. Plugin-check and the configured full gate passed. All 23 owner failure codes map to fixed text, and the timeout regression proved arbitrary child error text is suppressed. | `src/ops/resolve.spec.mjs`, `npm test`, `total-recall code-quality run --tier full`
- `2026-12-01T09:05Z` | Codex | Verified shared Git 2.3.7 after release | Origin main and v2.3.7 both resolve to `1385481e0c8ec5aa8b2932086d8119b9334ab873`. Installed hashes match. In a real two-sided conflict with `DECISION_TIMEOUT=invalid`, Decision exited 2 with `timeout_invalid` and Git exited 1 with the fixed text `Invalid decision timeout`. The normal preview returned `manual` at confidence 1.00 with `applied:false`. File SHA-256 and conflicted index entries remained identical across both checks. | `total-recall git resolve --json`, `total-recall git ls-remote`
- `2026-12-01T20:19Z` | Codex | GIT-SCHED-01 verified on the Mini | The baseline passed 149 tests. The 2.3.8 candidate passed all 151 tests and the full gate. Added regressions for Homebrew Git shadowed by Apple Git and for verifying a newly installed formula. The next daemon receipt is pending. | `src/ops/cli-meta.spec.mjs`, `total-recall code-quality run --tier full`
- `2026-12-01T20:40Z` | Codex | Verified shared Git 2.3.8 | The release tag and installed source resolve to `b86385f`. The real scheduled command under the system-first PATH selected Homebrew Git 2.56.1 and returned exit 0 with zero versions behind. Automations still shows the earlier daily slot. | `total-recall git cli update --scheduled`, `automations list --local`

- 2026-12-01T20:55:41Z — Codex verified the scheduled-maintenance refresh to SSSS 0.14.8 in the manifest, lockfile and installed engine. All configured gate commands passed. This dependency-only commit keeps the current plugin version.

- `2026-12-02T03:41Z` | Codex, Mac mini | GIT-FLEET-01 audit and plan | Confirmed 76 absolute project paths and one global row. Installed fleet and registered unmerged both exited 1 with the same registry error. Read the Mesh owner CLI and confirmed its JSON envelope and process exit both carry the remote exit code. Read the five project documents, owner Git skill and cached Codex manual. | `total-recall brain list --json`, `total-recall git fleet --json`, `total-recall git unmerged --registered --json`, Mesh `src/cli/mesh.mjs`, owner base `983d18dd`
- `2026-12-02T03:43Z` | Codex, Mac mini | Regressions before implementation | Exit 1. All five new cases failed as expected. The other 18 focused cases passed. Failures covered the current Core shape, missing partial rows in all three commands, and a dropped peer report. | `npm test -- src/ops/fleet.spec.mjs src/ops/unmerged.spec.mjs`
- `2026-12-02T03:45Z` | Codex, Mac mini | Shared registry parsing, local and Mesh partial output, version 2.3.9 and Git skill | All 23 focused tests passed. Plugin check passed. The Mesh fixture models the exit 1 JSON envelope from the Mesh owner and retains the peer's valid rows and named error. | `src/ops/_registry.mjs`, `src/ops/fleet.mjs`, `src/ops/unmerged.mjs`, `total-recall code-quality plugin-check --json`
- `2026-12-02T03:46Z` | Codex, Mac mini | Live Core registry readback from the isolated CLI | Fleet and registered unmerged returned 76 project rows and zero registry errors. Both exited 1 for an unrelated Domains worktree inspection error. Fleet reported `worktree-inspection, unmerged` and unmerged reported `Git status failed`. Local where exited 0 and found the owner commit. The brain identity list and linked main dependency file hashes matched before and after. | `fleet --json`, `unmerged --registered --json`, `where 983d18dd --local --json`
- `2026-12-02T03:46:31Z` | Codex, Mac mini | Owner suite, full gate and handoff | `npm test` passed all 156 tests in 19 files. The full gate ran its one configured check in the isolated checkout and reported exit 0, no skips and zero findings. Metaharness owns the commit. | Gate run `f96d5049-78c6-4d8c-8d88-366e2af2ead7`, job `mx5kuq3w-9239ae0c`

- `2026-12-03T01:09Z` | Codex on Mac mini | Started GIT-WORKTREE-01 | Verified 156/156 baseline tests, 12 GiB available, the installed 2.3.9 registry path fix, the worktree inventory gap and per-node Automations contract. Planned the inventory, safe sweep, merge cleanup, tests, release and live verification in the owner project. | `npm test`, `total-recall git fleet --json`, Automations owner source and upstream Git manuals.
- `2026-12-03T01:20Z` | Codex on Mac mini | Implemented GIT-WORKTREE-01 candidate | Added fleet inventory, registered sweep, process and stash checks, merge completion cleanup, an hourly per-node task and durable report. The initial full run passed 172/172; a subsequent bare-repository test exposed Git stash list's worktree dependency. Using the shared stash reflog passed the bare and stash regressions. The plugin manifest and dependency reuse checks passed. | `src/ops/_worktree-inspection.mjs`, `src/ops/worktree-sweep.mjs`, `src/ops/worktree-sweep.spec.mjs`, `total-recall code-quality plugin-check`

- `2026-12-03T01:23Z` | Codex on Mac mini | Released GIT-WORKTREE-01 | Main and annotated tag v2.4.0 resolve to `981d7039e6e32443fb4a4af862ec59d7365ee976`. Feature commit `425c388` and the existing dependency pin `c634e06` are both integrated. The clean owner revision passed all 173 tests across 20 files, plugin-check, and the full gate. The gate ran npm test with exit 0, zero findings and zero skips. | Gate receipt `184ac3dd-900e-4883-bb79-44efac1ca585`, `total-recall git ls-remote`, `total-recall plugin refresh`
- `2026-12-03T01:26Z` | Codex on Mac mini | Installed and verified the release on the Mini, cloud and MacBook | The Mini resolves the owner checkout. Both peers resolve the released Git commit and match the Mini's manifest and sweep source SHA-256 hashes. All three declare an enabled hourly task at minute 23 with per-node placement. The cloud daemon registered the task at 01:24 UTC. | `total-recall mesh exec`, `total-recall plugin info git`, Automations task inventory
- `2026-12-03T01:27Z` | Codex on Mac mini | Verified automatic and manual cleanup | The 18:23 America/Denver daemon slot exited 0. It removed the clean Automations inventory checkout and pruned missing Auth, Decision and Mesh registrations. All four branch refs still resolve. Operator Alerts accepted the notice for three worktrees older than seven days with outstanding work. Free disk space measured 13.74 GiB before and 16.14 GiB after that run. The removed tree accounted for 1.34 MiB. An independent dispatch checkout also disappeared between fleet and sweep. The manual apply returned exit 0 and kept 23 worktrees. Final fleet scanned 75 registry rows with 23 linked worktrees, zero missing folders and zero errors. The private reports record each keep reason and every outstanding commit ID and changed path. | Global brain logs `git-worktree-sweep-first-daemon.json` and `git-worktree-sweep.json`, Automations receipt `plugin-tasks:9a4ce93a91b565f24f3f`, `total-recall git fleet --json`
- `2026-12-03T01:30Z` | Codex on Mac mini | Restored the MacBook's task runner | The local daemon was stopped. The managed ensure command reported that the host lacks a managed service. The owner CLI started the fallback daemon, verified PID 98142 and logged the Automations scheduler starting in follower mode with cloud as leader. Peer schedule declarations were verified and the first completed peer slots were still pending. The Mini completed and verified its first scheduled slot. The owner's separate two-commit Metaharness branch has no linked checkout and remains visible in unmerged. | `total-recall daemon start`, `total-recall daemon logs`, `total-recall git unmerged --registered`

- `2026-12-03T01:51Z` | Codex on Mac mini | GIT-WORKTREE-02 audit and plan | Installed preview kept 18 of 18. Temporary-repository stash apply recovered the original bytes after native worktree removal. Verified stale `REBASE_HEAD` and exact detached base. Core and application source distinguish generated projections from the application vault's durable runtime documents and event receipts. The first full-gate attempt found a live machine lock. The retry passed at baseline commit `6ad3a7a` with no findings. | `worktree-sweep --json`, Git probe, gate `b1ea0a92-4e93-4693-863c-ca057363edb3`

- `2026-12-03T01:56Z` | Codex on Mac mini | Implemented the 2.4.1 sweep and verified the live preview | The initial focused run passed 23 of 24. Its future-clock test removed its own later fixture before that fixture had a marker. Corrected fixture order. `npm test` then passed 180 of 180 across 20 files and plugin-check passed. The installed preview completed with zero errors and removed the stash veto from every row. All 15 current worktrees still had other keep reasons. The two Core worktrees from the baseline and one other dispatch had independently disappeared by that scan. | `src/ops/worktree-sweep.spec.mjs`, `npm test`, `total-recall code-quality plugin-check`, `total-recall git worktree-sweep --json`

- `2026-12-03T01:59Z` | Codex on Mac mini | Released Git 2.4.1 | The clean-source full gate passed `npm run test` with zero findings and skips. Plugin-check and the plugin-skill reuse check passed. The atomic push published `main` and annotated tag `v2.4.1`. Remote HEAD and the peeled tag matched `73e2bcffabc546428ab3a8325e3866223beb1e35`. | Gate `9ac4f389-bbd6-41e2-88d1-9ad21cd3beec`, `total-recall git ls-remote --symref`
- `2026-12-03T02:01Z` | Codex on Mac mini | Verified the three installations | The Mac mini refreshed its existing shared owner link. The cloud node and MacBook updated their existing Git-sourced shared installs with the plugin manager. Six manifest, skill and sweep source files matched by SHA-256 on all three hosts. Each returned Git 2.4.1, declared the per-node hourly sweep, and had a running daemon. The Mini's previous scheduled receipt exited 0. Peer updaters retained their normal rollback snapshots. | `total-recall plugin info git`, Mesh exec, `total-recall automations show plugin-tasks:9a4ce93a91b565f24f3f`
- `2026-12-03T02:02Z` | Codex on Mac mini | Applied the released sweep | Exit 0, 68 Git repositories inspected, 16 linked worktrees kept, zero removed or pruned, zero errors. Every worktree had a recorded protection. The detached checkout's HEAD matches the verified origin default with 100 local changes. The earlier stale `REBASE_HEAD` and its worktree were no longer present by the preview. Volume free space was 26,452,377,600 bytes before and 25,974,284,288 bytes after, with no space reclaimed by this sweep. The Git owner has one pre-existing two-commit route branch without a linked worktree. | `total-recall git worktree-sweep --apply --json`, private brain log `git-worktree-sweep-v2.4.1-manual-2026-12-03.json`, `total-recall git unmerged --json`

- `2026-12-03T22:29Z` | Codex on Mac mini | GIT-WORKTREE-03 audit and plan | Confirmed the current Git and Metaharness worktree lists, scanned the owner commands and code, and read the current signed-official documentation through Metaharness. Recorded requirements and design before source changes. Isolated Metaharness job `mx84mco3-8d368591` owns the caller change because another job is active there and local main is ahead. | `git worktree list --porcelain`, `meta-harness docs-read`, owner worktree and sweep sources

- `2026-12-03T22:42Z` | Codex on Mac mini | Verified placement inventory and candidate behavior | Fleet returned 24 distinct linked paths across its 78 registry rows, two under the chosen root. Confirmed sibling, temp, Codex storage, Documents and home paths. No currently registered linked worktree appeared under a Claude Code directory in this sample. The first eight real-repository regressions passed. The initial broad check overlapped source edits and is unsuitable as a clean baseline. The first dedicated full run reached 187/188; Git's filter-branch help warning delayed the native comparison past its ten-second child timeout. The exhaustive comparison keeps the same command coverage, shares the plugin loader, and suppresses that documented test-only delay for both sides. Plugin-check and reuse validation passed after aligning the skill version. The temporary checkout's remote credential lookup failed; the linked main owner's Git Auth probe and fetch succeeded. | `git fleet --json`, `npm test -- src/ops/worktree-root.spec.mjs`, `npm test`, `code-quality plugin-check --json`, `git auth status --json`

- `2026-12-03T22:47Z` | Codex on Mac mini | Integrated and verified Git `f16e1f2` | Full `npm test` passed 189/189 in 21 files in the main checkout. Plugin-check passed. All three node settings returned the approved node-local root. Claude Code's documented user hooks were configured and the installed commands created and removed a real linked checkout under the Mini root. Codex documents a desktop Worktrees settings control, with no matching CLI configuration or management key found. The installed relocation dry run returned 11 candidates and reported active and missing checkouts. The Metaharness job has a known active checkout among the candidates, so apply waits for its terminal state. Added a final canonical containment check for case-sensitive volumes. | `npm test`, `code-quality plugin-check --json`, `git worktree-root --json`, `git worktree-relocate --json`, Mesh root readback, installed Claude Code hook probe

- `2026-12-04T00:11Z` | Codex on Mac mini | Published and installed Git 2.5.0 serially | The clean release `d1bf5dd` passed `npm test -- --maxWorkers=2` with 189 passes in 21 files. Plugin-check returned zero errors and warnings. GitHub's default branch and peeled `v2.5.0` tag both matched the tested SHA. Refreshed the Mini's owner link, then installed the exact release on the cloud node and MacBook one at a time. Root readback returned `~/github/.worktrees` on the Mini, `/root/.worktrees` on cloud and `~/Github/.worktrees` on MacBook. The first peer invocation failed before SSH because a Mesh CLI consumer still imported the removed `brainDir` named export. The Mesh owner switched it to deferred access and passed the entrypoint regression and plugin check. Both peer installs then exited zero. | `npm test -- --maxWorkers=2`, `code-quality plugin-check --json`, `git ls-remote`, `plugin refresh --global`, authenticated Mesh install and root readback

- `2026-12-04T00:28Z` | Codex on Mac mini | Verified Metaharness and applied relocation | Metaharness 0.5.34's `fix/shared-worktree-root` was published at `2aa57ef` with implementation `1de9d91`. The single-worker full suite ran 639 tests with 638 passes, one skip and zero failures. Plugin-check passed. The branch remains separate because the live load-admission job has overlapping changes. Claude Code's documented hooks are configured on the Mini. Codex documents its desktop Worktree root setting. The Mini preview found 13 candidates. Apply moved all 13 into the root with no errors, kept four already inside, kept five out-of-root worktrees in use and retained three missing registrations. Fleet verified all 13 destinations inside the root and labeled all eight outside entries. Fleet exited 1 because size or file activity could not be read for the active `land-a133` checkout, which was already inside. Unmerged still reports two unrelated Git branches and 14 unrelated Metaharness entries. | Private receipts `git-worktree-relocate-20261204T002627Z-preview.json`, `git-worktree-relocate-20261204T002627Z-apply.json`, `git-worktree-fleet-20261204T002627Z.json`, and `metaharness-0.5.34-shared-worktree-serial-20261204.log`
- 2026-12-06T02:07:48Z — Codex updated the five project documents. Recorded the live cloud updater failure and the successful Mini schedule under existing GIT-SCHED-01.

- 2026-12-11 — GIT-AUTH-VISIBILITY: SSSS plugin push refused because gh process lacks login, despite Auth github_token yielding HTTP 200, private repository and push permission. Repair Git-owned visibility guard using Auth and fixed GitHub API origin; validate actual push destination(s), keep public/unknown fail-closed, never expose credentials. Existing dependency bump retained; do not resume jobs.
- 2026-12-13 06:19 UTC · Codex repaired the three wrapper help paths. The regressions failed before the repair. The full owner suite passed 196 tests across 21 files on the Mac mini. Targeted Core scaffold synchronization copied the CLI repair and reported zero drift.


## GIT-WORKTREE-03 — December 13 operator consolidation follow-up

- Operator direction: use the Git plugin for all Git operations. If an operation is genuinely missing, extend the owning plugin, add regression coverage, update its project documents and verify the release rather than using an ad-hoc bypass. Do not create extra checkouts for this consolidation.
- Live verification: installed Git 2.5.3 resolves the canonical owner link and already exposes native Git passthrough, worktree-list/remove, worktree-sweep, fleet and unmerged. No new implementation is required for those operations.
- Earlier manual consolidation removed 11 extra checkouts, retained unique commits on existing branches, and archived local-only patches. The final AI Models worktree subsequently disappeared from the plugin's worktree inventory. The prior 82-repository scan and final check are local evidence, not a fleet-wide completion claim. Unmerged branches still need owner reconciliation.
- Installed `total-recall git worktree-sweep --json` exited 1 with one registry error: the registered Local Commander path is missing. All reported worktree arrays and duplicate checkout groups were empty. Registry owner reconciliation is outstanding; do not silently suppress the error or remove the registration without verifying ownership.
- Disk readback: approximately 27 GiB free. No new worktrees, branch merges or release propagation were performed by this follow-up.

- Registry reconciliation completed (December 13 follow-up): The registered Local Commander path was absent and Project Manager could not resolve a checkout. Core brain unregister was inspected and verified to remove only the registry row. Used the supported `total-recall brain unregister` operation for that exact missing path; no project files or vault records deleted. Installed `total-recall git worktree-sweep --json` then exited 0: 77 repository rows, zero extra worktrees, zero duplicate checkout groups, zero errors. Free space at scan: 25.729 GiB. Existing unmerged branches remain preserved; fleet-wide remote nodes not checked.
- 2026-12-16T03:51:19.770Z — ChatGPT: Align owner release identity for Core SSSS 0.16.0 dependency cohort (197/197 passed; release pending; no standalone plugin publication or deployment.)
- 2026-12-16T04:53:12.480Z — ChatGPT: Verify Git 2.5.4 on SSSS 0.17.0 (21 suites, zero failures, isolated HOME/TMPDIR; /private/tmp/tr-017-git-owner-u0TtPZ/result.log)
- 2026-12-16T04:53:47.123Z — ChatGPT: Push verified Git 2.5.4 owner release source (197/197 tests passed and 652 pinned Core files checked. Standalone public Store publication pending safe package boundary.)
