# GIT_PLUGIN_QUICKSTART — PRD

> **Project Prefix**: `GIT_PLUGIN_QUICKSTART`
> **Kanban State**: 🏗️ In Progress
> **Author**: Codex
> **Date**: 2026-11-21
> **Based on audit**: GIT_PLUGIN_QUICKSTART_AUDIT.md (Complete, 1015245)

---

## Requirement

A new operator can tell what Git does, run `total-recall git diff --cached --json`, and understand the observed result.

## Acceptance

- The owner README links to [Local CLI screenshot](quickstart.png) and distinguishes local discovery from the practical workflow.
- Check `cached: true` and `diffStat` for the local staged diff. An empty `diffStat` means no staged changes were reported.
- State changes and any provider prerequisites are stated beside their commands.
