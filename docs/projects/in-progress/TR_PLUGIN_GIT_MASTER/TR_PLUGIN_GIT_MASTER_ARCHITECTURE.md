# TR_PLUGIN_GIT_MASTER — Architecture

> **Project Prefix**: `TR_PLUGIN_GIT_MASTER`
> **Kanban State**: 🏗️ In Progress
> **Author**: Claude Code (Sonnet 5.5), Mac mini
> **Date**: 2026-12-05
> **Based on audit**: TR_PLUGIN_GIT_MASTER_AUDIT.md (Complete, 95574d1)

## Plugin shape (verified at 95574d1)

- Manifest `plugin.json`: id `git`, CLI `git`, handler `./cli.mjs`, one `owned_commands` gate for raw git, per-node tasks for `cli update --scheduled` (06:17) and `worktree-sweep --apply --scheduled --json` (minute 23 hourly), `startup_check` running `unmerged --json`.
- `cli.mjs`: built-in `audit`, `diff`, `identity`, `worktree-list`, `worktree-remove`; `loadRegistry` loads every `src/ops/*.mjs` module (operations and guards). A module that fails to load disables only its own operations.
- Dispatch: plugin operations first; `-h` on a shared name goes to git's own usage; everything else is git passthrough with guards before and after.
- `src/ops/`: `commit`, `auth`, `cli-meta`, `secret-firewall`, `rules`, `force-push`, `undo`, `fleet`, `unmerged`, `why`, `group`, `message`, `bisect`, `resolve`, `handoff`, `commit-memory`, `worktree-sweep`, `worktree-root`, `worktree-relocate`, `worktree-claude-hook`, plus helpers.
- `src/lib/`: runtime and context helpers.
- UI: `ui/home.js` (`tr-git-home`) and SSSS blocks in `ui/chunks/`.
- Package: `files` includes `src/`; dev dependency `total-recall-brain` 3.52.20; `@gregiteen/ssss-cli` 0.14.8.

## Boundaries

| Concern | Owner |
| --- | --- |
| Secret values, credentials | Auth plugin (`total-recall auth secret`); the plugin stores no secrets |
| Scheduling | Automations plugin on the owning node |
| Operator alerts | Operator alerts plugin; scheduled Git failures return to Automations |
| Wiki refresh | OpenWiki nightly task; commit-memory no longer requests a refresh |
| Worktree lifecycle for Metaharness | Git plugin root plus Metaharness caller (D-META-WORKTREE) |
| Core rename, scaffold bundle, `startup_check` host support | total-recall core (D-CORE-RENAME, D-CORE-SCAFFOLD) |

## Documentation layout

One master project holds the open plan. The archived GIT_PLUGIN, GIT_PLUGIN_QUICKSTART and GIT_SENTINEL_CARD folders are history. The README links the quick-start evidence at its archived path.
