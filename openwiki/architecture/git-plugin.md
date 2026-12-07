---
title: Git Plugin Architecture
description: How the Git plugin dispatches operations, wraps native Git, and declares its host entry points.
type: architecture
tags: [git, plugin, architecture, dispatch]
---

# Git Plugin Architecture

The manifest declares plugin ID and CLI namespace `git`, package version `2.5.0`, and CLI handler `./cli.mjs`. Its raw-command gate maps Git invocations to `total-recall git <same git command and arguments>`. The package includes the CLI, implementation, manifest, design tokens, UI, and Git skill. It pins the SSSS CLI dependency to `0.14.8`. [Plugin manifest](../../plugin.json) · [Package manifest](../../package.json) · [Git skill](../../skills/git/SKILL.md)

## Dispatch

- `loadRegistry` loads sorted `.mjs` modules under `src/ops/`, excluding test and spec modules. Modules can export named operations and ordered guards. A duplicate operation name fails registry loading. An import failure registers an unavailable operation under the failed module's basename and allows other modules to load. [CLI dispatcher](../../cli.mjs) · [Registry tests](../../src/registry.spec.mjs)
- The dispatcher handles `audit`, `identity`, `worktree-list`, `worktree-remove`, and `diff` with `--json` or `--base` in the CLI itself. It routes named feature operations such as `commit`, `auth`, and `worktree-create` to their modules. [CLI dispatcher](../../cli.mjs) · [Commit operation](../../src/ops/commit.mjs) · [Worktree root](../../src/ops/worktree-root.mjs)
- The native path inherits terminal I/O and returns Git's exit status when Git runs. Before guards can refuse the command or rewrite its arguments. After guards receive the command status, and their errors are reported separately. These guard phases wrap native passthrough and registry feature execution. [CLI dispatcher](../../cli.mjs)

## Host entry points

The manifest declares `audit` as the status command with a 60-second refresh interval and `unmerged --json` as the startup check with a 20-second timeout. Its per-node tasks run CLI maintenance and the worktree sweep. It also declares the repository Home panel and Auth session verification. [Plugin manifest](../../plugin.json)

See [Git Runtime Architecture](git-runtime.md), [Git Home](git-home.md), and [Fleet and Unmerged Work](../workflows/fleet.md) for the corresponding behavior.
