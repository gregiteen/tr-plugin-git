---
type: architecture  
title: Git Runtime Architecture
description: Runtime flow and integration of Git operations including authentication, commit guards, and undo functionality
tags: [git, runtime, operations]
verified:
  - by: openwiki/0.7.3
    at: 2026-11-12T20:37:27.692Z
sources:
  - id: openwiki-source-98c67528265205c4d8160cc2
    resource: repo://src/lib/runtime.mjs
  - id: openwiki-source-2ba257b966571aca4379a752
    resource: repo://src/ops/auth.mjs
  - id: openwiki-source-b36ce01cbd7b1f8ffe5f1dac
    resource: repo://src/ops/commit.mjs
generated: { by: "openwiki/0.7.3", at: "2026-11-10T06:00:50.842Z" }
---

The Git runtime architecture handles core Git operations while enforcing security and consistency through a layered plugin model.

## Authentication Flow  

Authentication integrates with Git's credential helper system:
- Maps hosts to auth keys stored securely [repo://src/ops/auth.mjs#L15-L23]  
- Sets up global Git config to use the plugin's credential helper [repo://src/ops/auth.mjs#L122-L155]
- Verifies HTTPS remotes and removes plaintext credentials [repo://src/ops/auth.mjs#L172-L185]

## Commit Guards

Commit operations enforce validation rules:
- Requires properly configured user identity [repo://src/ops/commit.mjs#L5-L12]
- Blocks commits with unresolved conflicts or detached HEAD [repo://src/ops/commit.mjs#L13-L25]
- Inherits terminal for interactive editors while applying credential guards [repo://src/ops/commit.mjs#L37-L45]

## Runtime Integration

The runtime system integrates Git operations with the Total Recall platform:
- Maintains isolated state stores per plugin [repo://src/lib/runtime.mjs#L12-L25]
- Provides secure execution of Git commands [repo://src/lib/runtime.mjs#L31-L40]
- Handles JSON results and output formatting consistently [repo://src/lib/runtime.mjs#L45-L50]
