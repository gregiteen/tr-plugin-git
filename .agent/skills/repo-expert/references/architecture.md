---
name: repo-expert
description: >-
  Use this skill when you need to understand codebase architecture, file
  structure, and runtime topology. MANDATORY: You MUST read the full SKILL.md
  file before executing.
repo_scoped: true
repository_id: "tr-plugin-git-sentinel"
generated_at: 2026-10-26T01:58:41.164Z
generated_from: tr-plugin-git-sentinel
---

# tr-plugin-git-sentinel — Codebase Architecture

> Reports the state of the current git repository: branch, dirty files, unpushed commits and stashes.

> **Auto-generated** by `npx total-recall skill generate-expert`. Regenerate anytime to stay current.

## Stack

- **Languages**: Markdown (10 files), JavaScript (5 files)
- **Tests**: Vitest
- **Module system**: module
- **Package manager**: npm

## Directory Structure

```
docs/
  projects/
    in-progress/  (1 items)
test/  (1 items)
ui/  (2 items)
```

## Agent Skills

- **project-management**: Manage five-file project docs, trackers, GitHub issues and reviews.
- **total-recall**: Operate Total Recall memory, instructions, plugin discovery and runtime; route auth/secrets, OpenWiki, CRM and mesh work to their owning plugins.

## Config Files

- **package.json scripts**: test
- vitest.config.mjs
- .env.example
- AGENTS.md
- CLAUDE.md
- INSTRUCTIONS.md
