# GIT_SENTINEL_CARD — Product Requirements Document

> **Project Prefix**: `GIT_SENTINEL_CARD`
> **Kanban State**: 🏗️ In Progress
> **Author**: Antigravity
> **Date**: 2026-10-25
> **Audit Reference**: `docs/projects/in-progress/GIT_SENTINEL_CARD/GIT_SENTINEL_CARD_AUDIT.md`

---

## 1. Executive Summary
The Git Sentinel plugin reports repository hygiene: unpushed commits, conflicted files, worktree dirty counts, upstream tracking status, and diff statistics. This document specifies requirements for `<tr-git-sentinel-card>`, standardizing its design tokens, ensuring theme adaptability, and eliminating validator warnings.

## 2. Problem Statement
The card face architecture is robust and follows the four-screen design (Hygiene, Changes, Upstream, Provenance). However, `record.mjs` reports 13 raw hex values because color literals are embedded inside fallback expressions rather than declared as `--face-*` custom properties at `:host`.

## 3. Goals and Non-Goals
### Goals
- Declare all color literals as explicit `--face-*` custom properties at `:host`.
- Reference host theme tokens (`--text-primary`, `--border`) consistently.
- Maintain four-screen navigation (Hygiene, Changes, Upstream, Provenance).
- Maintain fail-closed metric presentation using em dashes (`—`) when values are missing.
- Ensure all interactive controls enforce 44px minimum touch target sizing.
- Eliminate all validator warnings in `record.mjs`.

### Non-Goals
- Modifying underlying git CLI commands or output schemas.
- Adding decorative graphs or synthetic progress rings.
- Altering the operator workflow or command arguments.

## 4. User Personas & Core Journeys
### Persona
- **Operator (Greg)**: Verifies whether the local repository has unpushed commits, merge conflicts, or unstaged modifications before switching tasks.

### User Journeys
1. **Hygiene Assessment**: Operator views the verdict line, unpushed commits count, conflicted files, and worktree status.
2. **Diff Review**: Operator flips to the Changes tab to inspect modified files and summary diff statistics.
3. **Upstream Verification**: Operator flips to the Upstream tab to verify remote tracking alignment and ahead/behind counts.

## 5. Functional Requirements
- **FR-1**: The card must declare every color constant as a `--face-*` token at `:host`.
- **FR-2**: Dashboard host properties (`--text-primary`, `--border`) must govern primary text and borders.
- **FR-3**: Em dashes (`—`) must render for undefined counts without reassuring defaults.
- **FR-4**: Re-read actions must show busy states and disable interactive elements during execution.
- **FR-5**: Interactive buttons must maintain a minimum height of 44px.

## 6. Non-Functional Requirements
- **Performance**: Status renders within 20ms of payload arrival.
- **Accessibility**: Full keyboard tab order and focus-visible outlines.
- **Motion**: Reduced motion preferences must disable transition animations.

## 7. Success Criteria & Metrics
- `record.mjs` returns 0 errors and 0 card warnings.
- `npm test` passes 100% of test suites.
- Production UI renders cleanly across mobile, tablet, and desktop viewports.

### FR-Legacy: Legacy Code & Template Eradication
- Eradicate legacy copied template markup including metric strips, terminal deck readouts, and card layout wrappers.
- Prohibit simulated metrics or synthetic interval timers; all values must derive from authentic host execution channels.
- Enforce full design token integration declared in the design specification.

## Transferred from Total Recall core, 2026-11-05

Origin: `total-recall/docs/projects/archived/consolidated-into-total-recall-launch-plan/ECOSYSTEM_HARNESS_INTEGRATION`. This repository owns this work (Greg, 2026-11-05); the core launch plan tracks only whether it gates launch.

| ID | Requirement | Acceptance |
|---|---|---|
| T-R1 | `diff --patch` with optional `--base <branch>` and `--cached`; `worktree list|create|remove` (origin R4). | Each works with `--json` and human output, proven by unit tests |

## Git Sentinel CLI acceptance — 2026-11-05

**GS-R1 (GS-B01).** Prove actual unstaged, staged and base comparisons, including empty output and invalid refs. Unknown options must fail explicitly. Worktree listing reads while creation/removal have explicit mutating effects. Preserve existing status and identity JSON.

**GS-R2.** Audit distinguishes tracked local upstream data, unavailable upstream, command failure and observed clean state. Worktree removal requires validated repository ownership and explicit handling of dirty state.

**GS-R3 (GS-B03).** The worktree commands declare the required path operand and pass plugin validation in both the shared installation and bundled source.

## GS-UI · Repository Home and SSSS operation blocks

- Publish an authenticated native Home for repository audit, diff stats, and registered worktrees. Distinguish unknown upstream counts from measured zero.
- Require explicit confirmation naming the destination for creation and the registered path for removal. Keep Git's dirty removal guard in the Home workflow.
- Provide a root design and a semantic SSSS block with actual output bindings for each declared operation. Retire the legacy card.

## Focused operator blocks — 2026-11-08

Cover routine operator workflows with owner-authored blocks, including repository state, review, comparison, identity and worktrees. Each block must identify actual operations or output fields and explain the operator's next step.
