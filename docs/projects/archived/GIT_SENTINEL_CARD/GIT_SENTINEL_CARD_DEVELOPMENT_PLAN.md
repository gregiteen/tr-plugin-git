# GIT_SENTINEL_CARD — Development Plan

> **Project Prefix**: `GIT_SENTINEL_CARD`
> **Kanban State**: 🏗️ In Progress
> **Author**: Antigravity
> **Date**: 2026-10-25
> **Audit Reference**: `docs/projects/in-progress/GIT_SENTINEL_CARD/GIT_SENTINEL_CARD_AUDIT.md`
> **PRD Reference**: `docs/projects/in-progress/GIT_SENTINEL_CARD/GIT_SENTINEL_CARD_PRD.md`
> **Architecture Reference**: `docs/projects/in-progress/GIT_SENTINEL_CARD/GIT_SENTINEL_CARD_ARCHITECTURE.md`

---

## 1. Overview
This plan specifies the implementation steps required to standardize token declarations in `<tr-git-sentinel-card>`, eliminate validator warnings, and maintain test coverage.

## 2. Work Breakdown

### Phase 1: Tokenization Refactoring
- **Task 1.1**: Update `:host` styling in `ui/card.js` to declare `--face-*` custom properties for all light and dark theme colors.
- **Task 1.2**: Replace nested literal fallbacks with `--face-*-default` variables.
- **Task 1.3**: Verify that all media queries and context selectors reference defined token variables.

### Phase 2: Documentation & Testing
- **Task 2.1**: Update `ui/DESIGN.md` with complete token documentation.
- **Task 2.2**: Add `test/card-logic.test.mjs` verifying element registration and token consistency.
- **Task 2.3**: Verify test execution via `npm test`.

### Phase 3: Gate Enforcement
- **Task 3.1**: Run `record.mjs` against `tr-plugin-git-sentinel`.
- **Task 3.2**: Verify zero errors and zero card warnings.
- **Task 3.3**: Update project tracker and action log.

## 3. Risk Mitigation
- **Contrast regression**: Verify color contrast in both light and dark display modes.
- **Layout shift**: Maintain identical component box model and spacing rules.

## Transferred from Total Recall core, 2026-11-05

Origin: `total-recall/docs/projects/archived/consolidated-into-total-recall-launch-plan/ECOSYSTEM_HARNESS_INTEGRATION`. This repository owns this work (Greg, 2026-11-05); the core launch plan tracks only whether it gates launch.

### Patch and worktree tooling
1. Add `diff --patch`.
2. Add `worktree list|create|remove`.
3. Declare the operations in `plugin.json`, by hand.
4. Add tests for patch extraction and the worktree lifecycle.

## Git Sentinel CLI acceptance — 2026-11-05

1. Extend the existing transferred work with unsupported-option and staged/base fixtures and distinct operation effects.
2. Verify repository and linked-worktree lifecycle on the Mac mini, including dirty removal denial, unknown upstream and missing/failed Git. Run through the installed CLI before wiring new actions to the card.
3. Correct both positional path declarations by hand. Verify installed help and the core bundled manifest check.

## GS-UI · Repository Home and SSSS operation blocks

1. Declare and package the native Home and root design. Retire the legacy card and keep Auth session verification.
2. Use actual audit, diff, and worktree results. Extend worktree listing with the current root and test the existing CLI lifecycle in disposable Git repositories.
3. Hand-author and validate seven SSSS blocks. Verify the candidate native host contract and inspect the offline package.
4. Exercise the sandboxed Home against a disposable repository, including creation, confirmed clean removal, and dirty removal refusal.

## Focused operator blocks — 2026-11-08

Author distinct blocks for repository state, review, comparison, identity and worktrees. Validate them through the installed owner and run the package's existing tests. Exercise safe installed workflows and record separate evidence for any unavailable provider path.

## Commit operation — 2026-11-09 (A-003)

1. Add `commit --message <text> [--all] [<path>...]`: refuse a missing or machine-derived identity, refuse unresolved conflicts, stage `--all` or the named paths, refuse an empty commit, run the repository's own hooks, never push. Report the new commit, its files and author (`--json`).
2. Declare it in `plugin.json` with effect `write` and claim `git commit` in `gate.owned_commands`.
3. Spec every refusal and the success path in a real repository; verify through the installed `total-recall git-sentinel commit`.
