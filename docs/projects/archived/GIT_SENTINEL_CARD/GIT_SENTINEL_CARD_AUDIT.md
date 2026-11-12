# GIT_SENTINEL_CARD — Audit

> **Project Prefix**: `GIT_SENTINEL_CARD`
> **Kanban State**: 🏗️ In Progress
> **Author**: Antigravity
> **Date**: 2026-10-25
> **Audit Status**: Complete
> **Audited commit**: 46a506bbd92bc935ef7bb396866fcb801a24d5ba

---

## Process note
None. Audit is authored first before any subsequent project documents or code edits.

## 1. Scope and method
- **Request being audited for:** Modernize the Git Sentinel card face (`<tr-git-sentinel-card>`) into a fully tokenized, accessible, bespoke git hygiene console. Resolve raw hex color warnings, preserve fail-closed state rendering, and maintain screen navigation.
- **Repositories / paths in scope:** `/Users/gregoryiteen/github/tr-plugin-git-sentinel/ui/card.js`, `/Users/gregoryiteen/github/tr-plugin-git-sentinel/ui/DESIGN.md`, `/Users/gregoryiteen/github/tr-plugin-git-sentinel/vitest.config.mjs`, `/Users/gregoryiteen/github/tr-plugin-git-sentinel/test/`.
- **Out of scope:** Git CLI wrapper logic in `cli.mjs`.
- **Audit method:** Full source review, AST pattern search, unit test suite execution, and `record.mjs` validator analysis.

## 2. Inventory
| Area | Path | Size | Authored / generated | Tracked in git |
|---|---|---|---|---|
| Card Component | `ui/card.js` | 24.2 KB | Authored | Tracked |
| Design Tokens | `ui/DESIGN.md` | 1.8 KB | Authored | Tracked |
| Plugin Manifest | `plugin.json` | 2.2 KB | Authored | Tracked |
| CLI Runtime | `cli.mjs` | 9.5 KB | Authored | Tracked |
| CLI Test Suite | `cli.spec.mjs` | 6.2 KB | Authored | Tracked |

- **Entry points:** `cli.mjs` (CLI command), `ui/card.js` (Web Component `<tr-git-sentinel-card>`).
- **Tracked but should not be:** None.

## 3. Runtime surface
### Routes / commands
| Route or command | Method | Who can call it | File:line | Notes |
|---|---|---|---|---|
| `audit` | CLI | Operator / UI | `cli.mjs:50` | Hygiene verdict and worktree analysis |
| `diff` | CLI | Operator / UI | `cli.mjs:180` | Uncommitted diff stats and patch |

### Scheduled jobs and background processes
None. Audits execute upon explicit user or UI demand.

### Environment variables
None. Operates directly against local git worktrees.

## 4. Data and state
| State | Location | Format | Writer | Personal data? | Deployed / synced? |
|---|---|---|---|---|---|
| Worktree State | Local git repository | In-memory | `cli.mjs` | No | Ephemeral inspection |
| Audit Payload | Ephemeral | JSON | Git runner | No | Never stored |

## 5. Integrations
| Service | Account / credential | Where the credential comes from | Used at |
|---|---|---|---|
| Local Git | System git binary | Local user permissions | Git CLI invocation |

## 6. Security and privacy
- **Authentication:** Local CLI and host-mediated execution.
- **Redaction:** Git Sentinel never collects or exposes credentials.

## 7. Standing-rule conflicts
| Rule (source) | Conflict found | Evidence | Finding |
|---|---|---|---|
| Design Tokens | 13 raw hex values outside token declarations | `record.mjs` warning | `A-001` |
| Vitest Config | Test discovery included nested agent directories | `vitest.config.mjs:13` | `A-002` |

## 8. Quality baseline
- **Host and command:** Mac mini (`darwin-arm64`), `npm test`.
- **Result:** 9 tests pass in 913ms.
- **Record Validator:** 17 passed, 0 failed, 2 warnings (A-001 token warning, scaffold warning).

## 9. Debt and dead code
`ui/card.js` embeds raw fallback hex colors inside `var()` functions rather than declaring explicit `--face-*` token properties at `:host`.

## 10. Deploy and operations
- Shipped via npm (`tr-plugin-git-sentinel`).
- Zero breaking changes to CLI output or schema contracts.

## 11. Content and product fit
Card face provides genuine git hygiene information without fake gauges or decorative animations.

## 12. Findings register
| ID | Severity | Finding | Evidence | Impact | Recommendation | Disposition |
|---|---|---|---|---|---|---|
| A-001 | P1-high | 13 raw hex values outside token declarations | `record.mjs` | Palette inconsistency | Declare `--face-*` properties for fallback colors | fix in this project |
| A-002 | P2-med | Vitest configuration traversed nested directories | `vitest.config.mjs` | Slow test runner execution | Exclude agent worktree paths | fix in this project |
| A-003 | P0-critical | No `commit` operation, and the gate does not claim `git commit`, so agents commit with raw git and skip the identity check (2026-11-09, ssss-projects d3533c1) | `cli.mjs` VERBS; `plugin.json` gate.owned_commands | Plugin owns repo state but not the one write agents do most | Add `commit` (identity check, conflict refusal, explicit staging, no push) and claim `git commit` in the gate | fix in this project |

## 13. Impact on the requested change
Resolving finding A-001 achieves 100% clean validator status for the git-sentinel card face.

## 14. Decisions
| Question | Recommended default | Answer |
|---|---|---|
| Preserve four-screen design? | Yes, Hygiene/Changes/Upstream/Provenance provide comprehensive audit views | Adopted |

## Completion checklist
- [x] All sections completed without omissions
- [x] Baseline test results recorded
- [x] Preposition rule verified across all sentences

## Transferred from Total Recall core, 2026-11-05

Origin: `total-recall/docs/projects/archived/consolidated-into-total-recall-launch-plan/ECOSYSTEM_HARNESS_INTEGRATION`. This repository owns this work (Greg, 2026-11-05); the core launch plan tracks only whether it gates launch.

| ID | Finding | Evidence |
|---|---|---|
| T-001 | Only `--stat` diffs exist; there is no patch extraction or worktree isolation, both of which multi-agent execution needs (origin A-004, D-002). | Checked 2026-11-05: `git-sentinel --help` lists `audit|diff|help`; `cli.mjs` has neither `--patch` nor a `worktree` command |

## Git Sentinel CLI acceptance — 2026-11-05

Current Mac mini baseline from a disposable copy of the working source (base `c90e5eb` with local changes) and already installed dependencies. `npm test` exited 0. 11 Vitest tests passed. Installed-host, hardware and provider receipts remain separate.

**GS-B01 (P1, T-001)**. `cli.mjs:289–300` invokes only `git diff --stat`. The current parser accepts `--patch`, `--cached` and `--base` tokens without selecting any corresponding operation. `plugin.json` declares only read `audit`, `diff` and `identity`. Keep the existing transferred patch/worktree work active and distinguish unknown arguments from a successful empty patch.

**GS-B02 (P2)**. `cli.mjs:87–139` reads NUL-delimited porcelain and the locally stored upstream ref. It does not refresh the remote. Retain the existing unknown/no-upstream, unborn/detached and corrupted-index cases, and verify status from a linked worktree. The manifest has no standalone application capability.

Reviewed the official [Git status](https://git-scm.com/docs/git-status), [Git diff](https://git-scm.com/docs/git-diff) and [Git worktree](https://git-scm.com/docs/git-worktree) contracts on November 5.

**GS-B03 (P1).** Total Recall's bundled plugin validation rejected `worktree-create` and `worktree-remove`. Their CLI takes a required path operand, but both manifest arguments lack the positional declaration. The shared installation links this owner checkout. [Total Recall plugin schema](https://github.com/gregiteen/total-recall/blob/main/metadata.plugin.schema.json)

## GS-UI · Repository Home and SSSS operation blocks

The current owner declares seven operations, including separate effects for listing, creation, and removal. The retired card reads audit and diff but omits worktree inventory and actions. The Mac mini owner CLI returned a detached audit, a working-tree diff stat, two registered worktrees, and an identity audit. Ahead and behind compare against the local upstream ref. Git lists the main worktree first. The owner rejects current, main, and foreign removals, and Git requires force for dirty linked worktrees. [Git worktree](https://git-scm.com/docs/git-worktree), [Git diff](https://git-scm.com/docs/git-diff)

The first Chrome preview reached the audit and register but clipped lower controls in its test viewport. The candidate sandbox disallows form navigation, so use explicit buttons and the command bridge for the Home interactions.

## Focused operator blocks — 2026-11-08

The installed catalog has 7 validated page blocks and covers every declared operation. The authenticated Global Brain dashboard runner completed the `audit --json` local read with exit 0. More focused entries are needed for repository state, review, comparison, identity and worktrees. Live provider, privileged and remote operations remain separate acceptance checks.
