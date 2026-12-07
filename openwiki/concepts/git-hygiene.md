---
title: Git Hygiene
description: The identity, repository rules, and secret firewall that guard commits and pushes.
type: concept
tags: [git, identity, secrets, commit, push]
---

# Git Hygiene

Run `total-recall git identity --json` to inspect configured identity and author emails in local history. The checked `total-recall git commit` also validates the effective author and committer, including environment overrides, and requires a symbolic HEAD and a resolved index. The rules guard checks explicit `--author` and reused author identities where applicable. Interactive and patch commit modes require staging before commit so the guards can inspect what will be published. [CLI identity audit](../../cli.mjs) · [Commit operation](../../src/ops/commit.mjs) · [Rules guard](../../src/ops/rules.mjs) · [Prospective index](../../src/ops/_support.mjs)

## Publication rules

- On commit, the rules guard checks added or changed paths in the prospective index for `.github/workflows` and `docs/projects/`. When commit arguments change which paths Git will commit, the inspection uses a private index. [Rules guard](../../src/ops/rules.mjs) · [Prospective index](../../src/ops/_support.mjs)
- On push, the guard checks workflow paths in the resulting pushed tips, including tips whose commits the remote already has. A pushed tip that deletes earlier workflow files passes the workflow check. Machine-derived authors and committers and internal project records are still checked across outgoing commits. When push resolution falls back to a conservative history scan, every selected commit is treated as a tip. [Rules guard](../../src/ops/rules.mjs) · [Push inspection](../../src/ops/_support.mjs)
- The guard refuses `docs/projects/` in public repositories. A repository with no remote is treated as local. With a remote, the guard uses `gh repo view --json visibility` or a matching cached visibility result younger than 24 hours. If it cannot verify visibility for these paths, it refuses the command. [Rules guard](../../src/ops/rules.mjs)
- The push guard rewrites force requests to `--force-with-lease` when no lease was supplied, refuses `--mirror`, and requires `--reason <text>` for remote branch deletion. It records the deletion request before dispatching the push. [Force-push guard](../../src/ops/force-push.mjs)

## Secret firewall

The firewall sends prospective staged content or outgoing commit content to `total-recall auth secret scan --stdin --json` in batches. It scans whole changed blobs as well as the publishable patch text, and includes outgoing commit messages through the push patches. The patch filter discards lines beginning with `-` unless they begin with `---`. This lets a commit remove a leaked value when the remaining scanned content is clear. Submodule gitlinks (mode `160000`) are skipped when reading changed blobs. [Secret firewall](../../src/ops/secret-firewall.mjs)

A match refuses the command. The diagnostic names matched Auth keys, and a bounded follow-up scan attempts to provide `path:line` for staged blobs, `path@<short-commit>:line` for outgoing blobs, or a commit label for a match located in push patch text. It can fall back to key names when no location is available. Scan failures also refuse the command, with fixed diagnostics for inactive or missing Auth and other scan errors. [Secret firewall](../../src/ops/secret-firewall.mjs) · [Firewall tests](../../src/ops/secret-firewall.spec.mjs)
