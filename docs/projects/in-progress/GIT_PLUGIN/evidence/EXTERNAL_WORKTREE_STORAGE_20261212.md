# External worktrees and independent checkout inventory — 2026-12-12

- Added host-local external-volume enforcement; missing or internal roots fail closed.
- Added credential-free origin fingerprints and configured parent-directory discovery for independent checkouts; these remain review-only.
- Existing hourly sweep and job-end landed cleanup retain their protections.
- Verification: 35 worktree creation, lifecycle, safety, and duplicate inventory tests passed.
