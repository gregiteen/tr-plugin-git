# GIT_PLUGIN — Project Tracker

> **Project Prefix**: `GIT_PLUGIN`
> **Kanban State**: 🏗️ In Progress
> **Author**: Claude Code (Opus 5.5), Mac mini
> **Date**: 2026-11-09
> **Based on audit**: GIT_PLUGIN_AUDIT.md (Complete)
> **Predecessor**: GIT_SENTINEL_CARD (archived 2026-11-09; open items transferred below)

## Phase 1
- [ ] P1.1 Commit as checked passthrough (A-003, R4)
- [ ] P1.2 Passthrough of every git command (A-102, R2)
- [ ] P1.3 Sign-in through the auth store (A-103, A-105, R5)
- [ ] P1.4 Git CLI metadata and updates on every node (A-104, R6, R7)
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

## Action Log
- `2026-11-09T17:10Z` — Claude Code, Mac mini. Committed `ssss-projects` with raw `git commit` because git-sentinel had no commit operation; Greg flagged it. Recorded A-003/GS-C01 in GIT_SENTINEL_CARD; added `commitChanges`, the `commit` subcommand and a `git commit` gate claim; 4 specs; `npx vitest run` 17/17.
- `2026-11-09T17:15Z` — Saved global rules invariants-45e4311a (plugin `git`, every command, auth sign-in) and invariants-5a8e113b (git CLI metadata and updates on every node; corrected from per-command to CLI-level on Greg's clarification).
- `2026-11-09T17:20Z` — Audit: git 2.52.0 lists 170 commands; read git-scm gitcredentials and git-credential docs; `github_token` verified live (HTTP 200, gregiteen, repo/workflow/read:org/gist, value not printed); node sign-in: Mac mini gh helper + osxkeychain, droplet `store` with `/root/.git-credentials`, MacBook none; git versions 2.52.0 / 2.51.0 / 2.39.2 against upstream v2.56.0 (`git ls-remote --tags` on git/git); listed every `git-sentinel` reference in core, memory and registry. Wrote AUDIT, PRD, ARCHITECTURE, DEVELOPMENT_PLAN, this tracker.
