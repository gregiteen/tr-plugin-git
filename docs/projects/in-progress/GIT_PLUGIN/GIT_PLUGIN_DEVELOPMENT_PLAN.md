# GIT_PLUGIN — Development Plan

## GIT-SCHED-01 follow-up — December 5 cloud updater source

1. Inspect the exact daemon binary, PATH, and package ownership through the Git owner. Compare the installed source against GIT-SCHED-01 coverage.
2. Correct supported updater detection or explicitly report unmanaged status, preserving approved package boundaries. Verify the next live cloud slot against the identified binary and version.

## GIT-WORKTREE-03 — Implementation and delivery

1. Implement root, safe name and path resolution, raw addition guard, and structured create, including attached and existing branch forms for the Metaharness caller.
2. Reuse registry, process and Git operation inspection for relocation and conditional cleanup. Add placement to sweep and fleet and record release metadata.
3. Verify real repositories, nested paths and options, dirty and detached content, active processes, Git operation markers, dry run, relocation, and linked inventory. Run the full tests and plugin check on the Mini.
4. Verify Metaharness branches and lifecycle, land eligible work, and read back installation and root per node. Bind the documented Claude Code hooks from user settings to the Git owner for creation and conditional cleanup. Configure Codex through its Worktrees settings, then apply migration on the Mini and reconcile all outcomes.

## GIT-SCHED-01

Test an existing Homebrew Git that is shadowed by Apple Git. Test verification when Homebrew installs Git for the first time. Check the released command with system directories first and keep the scheduled receipt as the acceptance check.

> **Project Prefix**: `GIT_PLUGIN`
> **Kanban State**: 🏗️ In Progress
> **Author**: Claude Code (Opus 5.5), Mac mini
> **Date**: 2026-11-09
> **Based on**: GIT_PLUGIN_ARCHITECTURE.md

## Phase 1
1. **P1.1 Commit as checked passthrough.** Rework `commitChanges` into pre-checks (identity, conflicts, detached HEAD) followed by git's own `commit` with the caller's arguments. Specs: refusals, hooks, git's own flags (`-m`, `-a`, `--amend`, paths).
2. **P1.2 Passthrough.** Dispatch everything else to the real git, no shell, inherited stdio, exit code preserved. Spec: every name in `git --list-cmds=main,others,nohelpers` dispatches (help/usage exit codes match raw git), a TTY-free run of `log`, `status`, `rev-parse`, a failing command's exit code.
3. **P1.3 Sign-in.** `credential-helper`, `auth status|setup|map`, `GIT_CONFIG_*` injection for plugin-run git. Specs with a stub auth command; live check `ls-remote` against a private repository.
4. **P1.4 CLI metadata and update.** `cli [--json] [--all-nodes]`, `cli update [--scheduled]`, saved per node, SSSS event, manifest task. Specs with fixture outputs; live run on all three nodes.
5. **P1.5 Gate.** Single raw-git claim. Verify with the preflight gate check on a raw `git status`.
6. **P1.6 Rename.** Owner, repository, core bundled copy, frontend, script, rules, registry, symlink.
7. **P1.7 Roll out.** Install on every mesh node, `auth setup` on each, `cli update` on each, verify, then redo the ssss-projects commit check through `total-recall git`.

## Phase 2
R8 secret firewall, R9 undo, R10 force-push guard, R11 rules at commit and push, R12 fleet and where.

## Phase 3
R13–R19.

## Risks
- Core repository has another session's uncommitted work; touch only the named lines.
- Changing global git config on a node affects every tool on it; verify sign-in before removing old helpers.
- Droplet is production; git upgrades there touch no serving process, but the update source needs Greg's decision.

## UNMERGED-01 (2026-11-12)

1. `unmerged` op with specs on temporary repositories (landed, cherry-picked, worktrees, detached, prunable, kept, origin default, registered, summary bound). 2. fleet count and non-repository handling. 3. Firewall cause. 4. Manifest: subcommand and `startup_check`; README; version 2.1.0. 5. Install into the shared folder and bundle into Total Recall's scaffold with its core `startup_check` support.

## Alert routing repair

Guard the direct alert on the CLI invocation type and test both manual and scheduled failure paths. Verify the Mini CLI remains current and retain the cloud updater choice as an open operator decision.

## Decision default integration

1. Preserve the model-free call and handle structured Decision failures at the resolve boundary.
2. Test missing profile, secret-shaped diagnostics and abstention with the existing conflict fixture. Run plugin-check and the full owner gate on the Mac mini.
3. Verify a live proposal and the unchanged conflict stages and file, then record the release and shared installation.

## Exported Decision defaults and safe failure follow-up

Add Decision’s newly coded run failures to the resolve mapping. Use a real-conflict unit fixture with recognized codes, secret-shaped child payloads, and unknown codes. Run the full Git gate and prove invalid-timeout and live preview behavior with both shared installs.

## GIT-FLEET-01 — Registered repository scans

1. Reproduce the installed failure against the Mac mini's live Core list.
2. Run failing regressions for the global row plus a real linked worktree, mixed malformed rows, and Mesh exit 1 with structured partial results.
3. Update the shared reader and command output. Validate Mesh replies without discarding peer partial results. Synchronize the owner runtime versions and Git skill.
4. Run the regressions, whole owner suite and configured full gate in the isolated checkout. Run the candidate against the live registry and verify the registry and linked main dependency edits. Metaharness records the commit.

## GIT-WORKTREE-01 — Implementation and release

1. Extend Git fleet and share its worktree inspection with a new sweep operation.
2. Add bounded origin checks, complete keep reasons, targeted no-force removal and a merge completion guard.
3. Declare the hourly per-node task and alert condition. Update the skill, README and release version.
4. Test through real temporary repositories and the local configured gates. Verify the integrated owner revision and installed versions on the Mini, cloud and MacBook.
5. Run and verify the real Mini sweep, reconcile every remaining registration and record disk readings and schedule receipts.

## GIT-WORKTREE-02 — Implementation and release

1. Verify the live keep rules, the shared stash contract, the aged Git marker, the detached origin comparison and the documented storage owners.
2. Implement ignored-file eligibility, branch stash reporting and marker diagnostics for sweep and merge-triggered cleanup. Preserve the existing non-force Git checks.
3. Exercise removal and preservation with real temporary repositories. Run the full suite and plugin-check on the Mac mini. Synchronize the package, lockfile, manifest and Git skill at 2.4.1.
4. Land on the default branch, create the release tag and update the three existing global installs through their owning CLI. Verify installed versions, source identity, and the hourly task.
5. Apply the verified release on the Mini, record the private JSON report and disk readings, and inspect current unmerged state.

## Wrapper help for native commands

Reproduce each help request without Git on PATH. Verify local wrapper usage and run the existing CLI suite to cover normal Git passthrough.

## GIT-PROVISION-01
Implement preview/apply and mock REST/real Git fixture tests: private creation, empty existing resume, no overwrite/public/nonempty/identity/stale-plan refusals. Run owner tests before attempting real Shopping preview. Record actual provider failure or verified origin. No push or deployment from provisioning.

## PM-DOCS-COMMIT-01
1. Add `src/ops/docs-guard.mjs` and `src/ops/docs-guard.spec.mjs`.
2. Verify the guard is auto-discovered from `src/ops` and runs on commit.
3. Run full code-quality (test) → exit 0, 206/206.
4. Release and deploy remain pending; no version bump.

## GIT-UNMERGED-UNBORN-01
1. Update `inspectUnmerged` in `src/ops/unmerged.mjs` to return `unborn: true` and `outstanding: 0` when `HEAD` is a symbolic ref and zero branch or remote refs exist.
2. Add regression test in `src/ops/unmerged.spec.mjs` verifying unborn repositories pass while committed repositories lacking a default branch continue to fail closed.
3. Run `npm test` (209/209), `total-recall code-quality plugin-check`, and `total-recall git fleet --json`, sync `unmerged.mjs` to cloud, and commit and push to `origin/main`.
