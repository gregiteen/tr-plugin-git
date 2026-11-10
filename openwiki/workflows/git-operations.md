---
type: workflow
title: Git Operations
description: Detailed documentation of the Git plugin's operations, including audit, identity, diff, and worktree management.
tags: [git, workflow, repository]
verified:
  - by: openwiki/0.7.3
    at: 2026-11-09T19:00:21.953Z
sources:
  - id: openwiki-source-6e6e0516c7e2cc93dd718b69
    resource: repo://cli.mjs
generated: { by: "openwiki/0.7.3", at: "2026-11-09T19:00:21.953Z" }
---

# Git Operations

The Git plugin provides a set of operations for managing and auditing Git repositories. These operations include repository audits, identity checks, diff generation, and worktree management. Below is a detailed breakdown of each operation.

## Audit Operation

The `audit` operation collects a comprehensive report on the state of a Git repository. It checks:

- **Repository Status**: Whether the current directory is inside a Git worktree.
- **Branch State**: The active branch, whether the HEAD is detached or unborn.
- **Worktree Cleanliness**: Counts of staged, unstaged, untracked, and conflicted files.
- **Upstream Status**: The relationship between the local branch and its upstream (tracking, none, gone, etc.).
- **Stash Stack**: The number of stashed changes.
- **Last Commit**: The most recent commit message and hash.

### Example Output
```json
{
  "branch": "main",
  "headState": "branch",
  "isClean": false,
  "upstream": "origin/main",
  "upstreamStatus": "tracking",
  "unpushedCommits": 1,
  "behindCommits": 0,
  "stagedFiles": 2,
  "unstagedFiles": 1,
  "untrackedFiles": 0,
  "conflictedFiles": 0,
  "totalDirty": 3,
  "stashCount": 0,
  "lastCommit": "abc123 — Update README (2 hours ago)",
  "errors": [],
  "timestamp": "2023-10-01T12:00:00Z"
}
```

## Identity Operation

The `identity` operation checks the configured Git identity (name and email) and scans the repository's commit history for machine-derived email addresses (e.g., `user@hostname.local`).

### Example Output
```json
{
  "name": {
    "value": "John Doe",
    "source": "file:/path/to/.gitconfig"
  },
  "email": {
    "value": "john.doe@example.com",
    "source": "file:/path/to/.gitconfig"
  },
  "ok": true,
  "findings": [],
  "history": [
    {
      "email": "john.doe@example.com",
      "commits": 10,
      "machine": false
    }
  ],
  "machineCommits": 0
}
```

## Diff Operation

The `diff` operation generates a diff between the working directory and the index, or between the working directory and a specified base commit. It supports:

- **Patch Mode**: Shows the full diff with changes.
- **Stat Mode**: Shows a summary of changes.
- **Cached Mode**: Shows changes staged for commit.

### Example Output
```json
{
  "ok": true,
  "patch": "diff --git a/file.txt b/file.txt\nindex abc123..def456 100644\n--- a/file.txt\n+++ b/file.txt\n@@ -1 +1 @@\n-old content\n+new content",
  "cached": false,
  "base": "HEAD",
  "timestamp": "2023-10-01T12:00:00Z"
}
```

## Worktree Operations

The plugin supports managing Git worktrees:

1. **worktree-list**: Lists all registered worktrees for the repository.
2. **worktree-create**: Creates a new worktree linked to a specific commit.
3. **worktree-remove**: Removes a worktree (optionally forcing removal of dirty worktrees).

### Example Output
```json
{
  "ok": true,
  "worktrees": [
    {
      "path": "/path/to/main",
      "head": "abc123",
      "branch": "main",
      "bare": false,
      "detached": false,
      "locked": false,
      "prunable": false
    },
    {
      "path": "/path/to/feature",
      "head": "def456",
      "detached": true,
      "bare": false,
      "locked": false,
      "prunable": false
    }
  ]
}
```

## Passthrough Mode

Any Git command not explicitly handled by the plugin (e.g., `git pull`, `git commit`) is passed through to the native Git executable. This ensures compatibility with all standard Git commands.

## Error Handling

- **Missing Git Executable**: Returns an error if Git is not installed or not found in the PATH.
- **Invalid Repository**: Returns an error if the current directory is not a Git repository.
- **Failed Operations**: Returns detailed error messages for failed operations (e.g., diff generation, worktree creation).

## Configuration

The plugin respects Git's standard configuration (e.g., `user.name`, `user.email`) and environment variables (e.g., `GIT_AUTHOR_NAME`, `GIT_COMMITTER_EMAIL`).

## Usage

```bash
total-recall git audit
total-recall git identity
total-recall git diff --json --patch
total-recall git worktree-list
total-recall git worktree-create /path/to/new-worktree --base HEAD
total-recall git worktree-remove /path/to/worktree --force
```

For more details, run `total-recall git --help`.
