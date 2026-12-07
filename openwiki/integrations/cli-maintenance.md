---
title: Git CLI Maintenance
description: How the Git plugin measures CLI versions, selects installers, and reports maintenance failures.
type: reference
tags: [git, cli, maintenance, automations]
---

# Git CLI Maintenance

`total-recall git cli --json` reports the Git executable selected by `PATH`. It records `version`, `resolved_path`, `install_source`, `build_options`, `latest_upstream`, `release_notes_url`, `versions_behind`, `checked_at`, and `hostname`. The install source is `brew`, `apt`, `apple-clt`, or `other`. The upstream source is stable `v<major>.<minor>.<patch>` tags from `https://github.com/git/git`. `versions_behind` counts stable releases newer than the installed version. [CLI maintenance implementation](../../src/ops/cli-meta.mjs)

Successful upstream results are cached in `upstream.json` for 24 hours in plugin state. If a refresh fails, the upstream result is marked stale and upstream version and drift are unknown. Local measurements are stored in `cli-<hex-hostname>.json` and appended as `git.cli_checked` events to `cli-events.jsonl`. `total-recall git cli --all-nodes --json` invokes the local check on mesh nodes and reports failures per node. [CLI maintenance implementation](../../src/ops/cli-meta.mjs) · [Runtime state](../../src/lib/runtime.mjs)

## Update and verify

`total-recall git cli update --json` forces an upstream check. When Git is behind, it uses `brew upgrade git`, `apt-get install --only-upgrade -y git`, or `brew install git` for Apple Git when Homebrew is available. It reports an error for an unsupported source or unavailable installer. The update succeeds only if its final measurement reports zero versions behind. [CLI maintenance implementation](../../src/ops/cli-meta.mjs)

When `/usr/bin/git` wins `PATH`, the updater checks for an existing Homebrew Git at `$(brew --prefix git)/bin/git` and targets that installation if found. When it installs Homebrew Git to supplement Apple Git, it verifies the newly installed formula binary directly. Plain `git cli` still reports the executable selected by `PATH`. [CLI maintenance implementation](../../src/ops/cli-meta.mjs) · [Maintenance tests](../../src/ops/cli-meta.spec.mjs)

The manifest declares `cli update --scheduled` at `17 6 * * *` with `per-node` placement. A manual update failure attempts an operator alert through `total-recall alerts send`. A scheduled failure returns the diagnostic and exit 1 so Automations can handle escalation. [Plugin manifest](../../plugin.json) · [CLI maintenance implementation](../../src/ops/cli-meta.mjs)
