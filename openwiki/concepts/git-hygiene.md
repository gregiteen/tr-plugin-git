---
type: version-control
title: Git Hygiene
description: Best practices and principles for maintaining Git hygiene, including commit identity, audit checks, and repository state.
tags: [git, version-control, best-practices]
sources:
  - id: openwiki-source-84a72d4700ad83af5d248a61
    resource: repo://src/ops/rules.mjs
  - id: openwiki-source-e4f56a48229a06cbb9efb7f4
    resource: repo://src/ops/secret-firewall.mjs
generated: { by: "openwiki/0.7.3", at: "2026-11-09T19:00:21.953Z" }
verified:
  - by: openwiki/0.7.3
    at: 2026-11-13T03:01:24.127Z
---

# Git Hygiene

Git hygiene refers to the set of best practices and principles for maintaining a clean, efficient, and auditable Git repository. Proper Git hygiene ensures that the repository remains easy to navigate, debug, and collaborate on, while also providing a clear history of changes for future reference.

## Key Principles

1. **Atomic Commits**
   - Each commit should represent a single logical change. Avoid bundling unrelated changes into a single commit.
   - Use descriptive commit messages that explain the "why" behind the change, not just the "what."

2. **Commit Identity**
   - Configure Git with your correct name and email address to ensure proper attribution of commits.
   - Use tools like `git config` to set these values globally or per-repository.

3. **Branch Management**
   - Use feature branches for development work to isolate changes and avoid polluting the main branch.
   - Delete stale branches after they are merged to keep the repository clean.

4. **Rebasing vs. Merging**
   - Prefer rebasing over merging to maintain a linear history, especially for feature branches.
   - Avoid rebasing shared branches to prevent conflicts for other collaborators.

5. **Audit and Review**
   - Regularly review the commit history to identify and fix issues like merge conflicts, large binary files, or unnecessary commits.
   - Use tools like `git log`, `git blame`, and `git bisect` to investigate changes and debug issues.

6. **Repository State**
   - Keep the repository free of untracked files and unnecessary build artifacts by using `.gitignore`.
   - Periodically run `git gc` to optimize the repository and clean up loose objects.

## Best Practices

### Commit Messages
- Follow a consistent format, such as:
  ```
  <type>(<scope>): <subject>
  
  <body>
  
  <footer>
  ```
  Where:
  - `type` describes the kind of change (e.g., `feat`, `fix`, `docs`).
  - `scope` is optional and describes the part of the codebase affected.
  - `subject` is a concise summary of the change.
  - `body` provides additional context or rationale.
  - `footer` includes metadata like issue references or breaking changes.

### Branch Naming
- Use a consistent naming convention, such as:
  - `feature/<description>` for new features.
  - `bugfix/<description>` for bug fixes.
  - `hotfix/<description>` for urgent fixes.

### Code Review
- Use pull requests (or merge requests) to facilitate peer review.
- Ensure all changes are reviewed and tested before merging into the main branch.

### Tools and Automation
- Use Git hooks (e.g., pre-commit, pre-push) to enforce standards like linting, testing, and commit message formatting.
- Integrate CI/CD pipelines to automate checks and ensure code quality before merging.

## Common Pitfalls

1. **Large Commits**
   - Avoid committing large files or binary assets directly to the repository. Use Git LFS (Large File Storage) for such files.

2. **Squash and Merge**
   - Squash commits when merging feature branches to keep the history clean and focused.

3. **Force Pushing**
   - Avoid force-pushing (`git push --force`) to shared branches, as it can disrupt others' work.

4. **Ignoring `.gitignore`**
   - Regularly update the `.gitignore` file to exclude build artifacts, logs, and other transient files.

By adhering to these principles and practices, teams can maintain a healthy Git repository that is easy to manage, audit, and collaborate on.
