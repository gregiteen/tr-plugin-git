# TR_PLUGIN_GIT_MASTER — PRD

> **Project Prefix**: `TR_PLUGIN_GIT_MASTER`
> **Kanban State**: 🏗️ In Progress
> **Author**: Claude Code (Sonnet 5.5), Mac mini
> **Date**: 2026-12-05
> **Based on audit**: TR_PLUGIN_GIT_MASTER_AUDIT.md (Complete, 95574d1)

## Product

The Git plugin (`git`, package `tr-plugin-git`) is the whole git CLI through Total Recall: every git command runs through the plugin with guarded commits and pushes, auth-store sign-in, undo snapshots, fleet and worktree state, and recorded intent.

## Requirements still open (from the audit)

| ID | Requirement | Source finding | Master task |
| --- | --- | --- | --- |
| PR-1 | The plugin is named `git` in core as well as in this repository; no `git-sentinel` reference remains in core, memory or the registry. | F-01 | M1 |
| PR-2 | Release 2.5.0 or later runs on every mesh node; live checks cover R13–R19 and a real commit through the plugin in ssss-projects. | F-05 | M2 |
| PR-3 | Audit and identity are verified in a disposable linked worktree and on the installed host. Local upstream freshness is reported apart from a remote check. | GS-B02 | M3 |
| PR-4 | The Home card renders on the dark dashboard at 360, 768 and 1280 px with no template code or simulated state. | Card item | M4 |
| PR-5 | Core bundles the current plugin in its scaffold, with `startup_check` support. | F-01 | M5 |
| PR-6 | Every node has a managed Git installer source decided by Greg. | F-07 | M6 |
| PR-7 | The repository name matches `tr-plugin-git` once Greg approves. | F-07 | M7 |
| PR-8 | Machine-address commits in ssss-projects are reported; history is rewritten only if Greg directs. | F-07 | M8 |
| PR-9 | Pushing and publishing the package happens on Greg's word. | F-07 | M9 |
| PR-10 | The shared worktree root is integrated in Metaharness and every retained path is reconciled. | F-06 | M10, M11 |

## Requirements already met (history)

R1–R19 module work, the checked commit and push path, guards, undo, fleet, `unmerged`, worktree sweep and placement, Decision-backed conflict proposals and the quick-start README are implemented and recorded in the archived GIT_PLUGIN and GIT_PLUGIN_QUICKSTART projects.

## Non-goals

No change to plugin runtime behavior in this consolidation. No publication, no history rewrite, no repository rename and no installer choice without Greg.
