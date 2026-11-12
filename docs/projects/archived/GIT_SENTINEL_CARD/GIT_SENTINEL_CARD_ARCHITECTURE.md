# GIT_SENTINEL_CARD — Technical Architecture

> **Project Prefix**: `GIT_SENTINEL_CARD`
> **Kanban State**: 🏗️ In Progress
> **Author**: Antigravity
> **Date**: 2026-10-25
> **Audit Reference**: `docs/projects/in-progress/GIT_SENTINEL_CARD/GIT_SENTINEL_CARD_AUDIT.md`
> **PRD Reference**: `docs/projects/in-progress/GIT_SENTINEL_CARD/GIT_SENTINEL_CARD_PRD.md`

---

## 1. System Overview
`<tr-git-sentinel-card>` renders repository hygiene through four distinct screens within Shadow DOM. It calls `this.host.run('audit', ['--json'])` and `this.host.run('diff', ['--json'])` to collect worktree data.

```mermaid
flowchart TD
  Host["Dashboard Host"] --> Card["tr-git-sentinel-card Custom Element"]
  Card --> ScreenManager["Screen Manager (Hygiene, Changes, Upstream, Provenance)"]
  ScreenManager --> HostRun["host.run('audit' | 'diff')"]
  HostRun --> GitCLI["Git Sentinel CLI Runtime"]
  GitCLI --> GitCore["Local Git Binary"]
  GitCore --> Payload["JSON Audit / Diff Response"]
  Payload --> CardRenderer["Fail-Closed Value Renderer"]
  CardRenderer --> ShadowDOM["Shadow DOM Presentation Layer"]
```

## 2. Design Token System
To satisfy validator constraints, all color literals are declared under `--face-*` custom properties at `:host`:

```css
:host {
  --face-ok: #047857;
  --face-warn: #b45309;
  --face-danger: #b91c1c;
  --face-text-default: #111827;
  --face-muted-default: #6b7280;
  --face-line-default: #e5e7eb;
  --face-surface-default: #f9fafb;
  --face-accent-default: #b45309;

  --face-dark-ok: #34d399;
  --face-dark-warn: #fbbf24;
  --face-dark-danger: #f87171;
  --face-dark-text: #e8eaf0;
  --face-dark-muted: #a2a8b8;
  --face-dark-line: #2a3040;
  --face-dark-surface: #171a23;

  --face-text: var(--text-primary, var(--face-text-default));
  --face-muted: var(--text-secondary, var(--face-muted-default));
  --face-line: var(--border, var(--face-line-default));
  --face-surface: var(--bg-secondary, var(--face-surface-default));
  --face-accent: var(--card-color, var(--face-accent-default));
}
```

Dark mode themes update these variables cleanly without embedding raw hex values in media queries or context selectors.

## 3. Four-Screen Model
1. **Hygiene**: Verdict line, dirty file breakdown, unpushed count, conflict indicators.
2. **Changes**: Staged, unstaged, and untracked file paths with line change statistics.
3. **Upstream**: Remote branch binding, ahead/behind counters, and tracking state.
4. **Provenance**: Raw JSON outputs for deep auditing and developer inspection.

## 4. Error Handling & Invariants
- When an audit fails, figures reset to em dashes (`—`) to prevent false cleanliness assumptions.
- In-flight requests activate the busy indicator and disable action buttons.
- No synthetic or mock data is injected into the component state.

## Transferred from Total Recall core, 2026-11-05

Origin: `total-recall/docs/projects/archived/consolidated-into-total-recall-launch-plan/ECOSYSTEM_HARNESS_INTEGRATION`. This repository owns this work (Greg, 2026-11-05); the core launch plan tracks only whether it gates launch.

Extend `cli.mjs`. Git runs through array arguments with no shell. Keep `audit` and `diff --stat` unchanged. `worktree remove` refuses a dirty worktree unless `--force` is passed.

## Git Sentinel CLI acceptance — 2026-11-05

Use Git's argument-vector calls and NUL-delimited machine formats. Parse and validate requested modes and refs before calling Git. Separate worktree listing from creation/removal at the operation boundary so read-only contexts cannot mutate. Patch and status consumers need the same source identity and error semantics.

Declare each worktree path as a required positional CLI argument in the owner manifest. Keep the bundled manifest aligned with that owner contract.

## GS-UI · Repository Home and SSSS operation blocks

The sandboxed Home uses the authenticated command bridge for `audit`, `worktree-list`, and explicitly requested `diff` statistics. `worktree-list` also reports the current worktree root when available, so the UI can distinguish the current and main worktrees from removable linked trees. Create and remove use their separately declared commands with explicit confirmation and argument arrays. Home sends ordinary removal without force.

The comparison disclosure exposes its expanded state to assistive technology. Its action button and the create confirmation use the command bridge without form navigation.

Build the SSSS catalog from the seven real owner operations. Bind status fields and result flags where practical. Keep worktree paths, author email addresses, and patch content out of selection metadata.

## Focused operator blocks — 2026-11-08

Store focused SSSS blocks in `ui/chunks` and reuse the owner commands, selected-brain access policy and existing design. Bind only verified output pointers. Keep privileged and sensitive controls behind existing safeguards.
