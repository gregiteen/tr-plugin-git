---
title: Auth Store Integration
description: How the Git credential helper maps HTTPS hosts to Auth keys and verifies their use.
type: reference
tags: [git, auth, credentials, https]
---

# Auth Store Integration

`total-recall git auth map <host> <KEY>` stores a host-to-key mapping in plugin state (`auth.json`). Hosts are normalized to lowercase and may include a port. The default mapping is `github.com` to `github_token`. The Auth plugin supplies the credential for the mapped key. [Auth implementation](../../src/ops/auth.mjs) · [Runtime state](../../src/lib/runtime.mjs)

## Credential helper

The Auth guard appends two Git configuration entries for each mapped HTTPS host using `GIT_CONFIG_COUNT`, `GIT_CONFIG_KEY_n`, and `GIT_CONFIG_VALUE_n`. The first entry resets the helper list for that host. The second installs `!total-recall git credential-helper`. The helper reads a Git protocol request on stdin. It uses `total-recall auth secret get <KEY> --json` for mapped HTTPS hosts and returns `username=x-access-token`, the password, and `quit=true` on Git's protocol pipe. `store`, `erase`, unmapped hosts, and non-HTTPS requests produce no credential output. Failed reads or unusable values return `quit=true` and a fixed error. [Auth implementation](../../src/ops/auth.mjs) · [Auth tests](../../src/ops/auth.spec.mjs)

## Check or configure sign-in

- `total-recall git auth status --json` checks the configured HTTPS `origin`, or `GIT_PLUGIN_AUTH_REMOTE` when set. The URL must exclude user information, query strings, and fragments. Verification requires a mapped key, a successful live `git ls-remote`, and a helper probe receipt for that check. A successful public read alone is insufficient. JSON reports `key_present`, `remote_read`, `credential_used`, `verified`, and `helper_wired` without the credential value. [Auth implementation](../../src/ops/auth.mjs)
- `total-recall git auth setup` writes global helper entries for `https://github.com` and requires verified access to a private GitHub HTTPS repository. After verification it removes legacy global `gh auth git-credential` helper entries and the existing `~/.git-credentials` file, if present. If setup fails, it attempts to restore the previous GitHub helper entries. [Auth implementation](../../src/ops/auth.mjs)
