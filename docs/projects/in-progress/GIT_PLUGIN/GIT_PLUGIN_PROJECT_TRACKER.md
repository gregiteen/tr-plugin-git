# GIT_PLUGIN — Project Tracker

> **Project Prefix**: `GIT_PLUGIN`
> **Kanban State**: 🏗️ In Progress
> **Author**: Claude Code (Opus 5.5), Mac mini
> **Date**: 2026-11-09
> **Based on audit**: GIT_PLUGIN_AUDIT.md (Complete)
> **Predecessor**: GIT_SENTINEL_CARD (archived 2026-11-09; open items transferred below)

## Phase 1
- [x] P1.1 Commit as checked passthrough (A-003, R4). Module complete; 13 module specs pass. Protected dispatcher and legacy-spec blockers remain below.
- [ ] P1.2 Passthrough of every git command (A-102, R2)
- [x] P1.3 Sign-in through the auth store (A-103, A-105, R5). Module complete; 21 module specs pass. Live node checks remain P1.7.
- [x] P1.4 Git CLI metadata and updates on every node (A-104, R6, R7). Module complete; 13 module specs pass. Manifest task and live node checks await manual integration and P1.7.
- [ ] P1.5 Gate claims all raw git (R3)
- [ ] P1.6 Rename to `git` (A-101, R1)
- [ ] P1.7 Roll out to every node and verify; redo the ssss-projects commit check through the plugin

## Phase 2
- [ ] R8 Secret firewall
- [ ] R9 Undo for destructive commands
- [ ] R10 Force-push guard
- [ ] R11 Rules at commit and push
- [ ] R12 Fleet and where

## Phase 3
- [ ] R13 why · R14 session-grouped commits · R15 intent messages · R16 memory on commit · R17 agent bisect · R18 conflict help · R19 hand-off bundle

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
- `2026-11-09T17:10Z` — Claude Code, Mac mini. Committed `ssss-projects` with raw `git commit` because git-sentinel had no commit operation; Greg flagged it. Recorded A-003/GS-C01 in GIT_SENTINEL_CARD; added `commitChanges`, the `commit` subcommand and a `git commit` gate claim; 4 specs; `npx vitest run` 17/17.
- `2026-11-09T17:15Z` — Saved global rules invariants-45e4311a (plugin `git`, every command, auth sign-in) and invariants-5a8e113b (git CLI metadata and updates on every node; corrected from per-command to CLI-level on Greg's clarification).
- `2026-11-09T17:20Z` — Audit: git 2.52.0 lists 170 commands; read git-scm gitcredentials and git-credential docs; `github_token` verified live (HTTP 200, gregiteen, repo/workflow/read:org/gist, value not printed); node sign-in: Mac mini gh helper + osxkeychain, droplet `store` with `/root/.git-credentials`, MacBook none; git versions 2.52.0 / 2.51.0 / 2.39.2 against upstream v2.56.0 (`git ls-remote --tags` on git/git); listed every `git-sentinel` reference in core, memory and registry. Wrote AUDIT, PRD, ARCHITECTURE, DEVELOPMENT_PLAN, this tracker.
- `2026-11-09T19:28Z` — Codex. Read the whole CLI, CLI spec, and absolute owner GIT_PLUGIN five-file plan. Used Total Recall help, plugin info, startup check, mesh help, and auth secret help. Read native PluginStateStore and Stripe's nativeLedger integration. Checked official Git and installer documentation. No preflight receipt was rewritten. Shared readiness reported an unverified server process.
- `2026-11-09T19:33Z` — Codex, P1.1/P1.3/P1.4. Added the three operation modules, the runtime helper, and test fixture support in this checkout. Preserved the protected integration files. Added `src` to Vitest discovery. Implemented native commit forwarding, auth helper injection and protocol handling, setup verification/rollback, per-node SSSS metadata, upstream caching, mesh reads, and installer updates. No real setup or update ran.
- `2026-11-09T19:36Z` — Codex, verification. Ran module specs. Fixed gh helper recognition and canonical Homebrew prefix comparison after failing specs exposed those defects. Reran auth and metadata specs: 32 tests passed, exit 0. Commit specs had passed 13 tests, exit 0.
- `2026-11-09T19:37Z` — Codex, full-suite check. The legacy missing-message test opened an editor in its disposable repository. Verified the editor's cwd, terminated that owned editor, and inspected the actual test result. Reran with a test-process editor setting. Five protected CLI/spec failures remained. Added `GIT_EDITOR=true` to Vitest's test environment so later suite runs finish without an editor.
- `2026-11-09T19:39Z` — Codex, auth verification. Added secret-free credential-use proof so an anonymous remote read cannot authorize plaintext removal. Added two specs. Auth specs: 21 passed, exit 0. Full `npx vitest run`: 62 passed, 5 failed, exit 1. Recorded the protected-file conflicts and the missing alerts installation.
- `2026-11-09T19:41Z` — Codex, final verification and tracking. Ran all three module specs after the final auth change: 47 passed in 3 files, exit 0. `total-recall git-sentinel diff --check` passed. Ticked only P1.1, P1.3, and P1.4 for module completion. Recorded manual manifest, README, packaging, dispatcher, legacy-spec, and rollout work above. No jobs remain from these test runs. No commit was made in this checkout.
