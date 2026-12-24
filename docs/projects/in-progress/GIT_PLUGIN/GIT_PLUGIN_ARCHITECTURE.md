# GIT_PLUGIN — Architecture

## GIT-SCHED-01 follow-up — December 5 cloud updater source

The Git plugin owns binary discovery and updater selection. Core supplies the daemon environment. Prove the running cloud task's binary and PATH before attributing the cloud failure to the earlier Mini PATH issue.

## GIT-WORKTREE-03 — Root and lifecycle ownership

Use global Git config `totalrecall.worktreeRoot` because it is readable without a repository and scoped to the local user account. Default to the user's home `.worktrees` for a stable result across repositories and set the approved repository-parent root explicitly on each node. Resolve repository identity from the primary checkout in Git's worktree list. Plan paths with physical ancestors to handle symlinks and reject escapes. Commands and reports share that resolver. Report placement separately from sweep eligibility. Relocation rechecks the registration, process evidence and Git operation markers before Git moves the directory. Git owns Metaharness's conditional non-force removal and keeps branch refs.

## GIT-SCHED-01

Resolve Homebrew's installed Git with `brew --prefix git` and use its executable for the updater's version and build probes. Use its stable formula path to resolve the executable again after an install. Keep the existing upstream source and installer selection.

> **Project Prefix**: `GIT_PLUGIN`
> **Kanban State**: 🏗️ In Progress
> **Author**: Claude Code (Opus 5.5), Mac mini
> **Date**: 2026-11-09
> **Based on**: GIT_PLUGIN_PRD.md

## 1. Dispatch
`run(argv)` takes the first word after `git`:
1. Plugin operations with no git command of the same name: `audit`, `identity`, `cli`, `auth`, `credential-helper` (the helper entry), later `fleet`, `where`, `why`, `undo`.
2. Checked git commands: `commit` (R4), later `push` (R8–R11) and the destructive set (R9). Checks run first; then the real command runs with the caller's arguments unchanged.
3. Everything else: passthrough.

Passthrough runs `execFileSync`/`spawnSync` of the resolved git binary, no shell, `stdio: 'inherit'`, the caller's cwd and environment, and returns git's exit status as `process.exitCode`. Interactive commands (pager, editor, `add -p`, `rebase -i`) keep the terminal.

## 2. Sign-in
Plugin-run git gets two config entries per invocation through `GIT_CONFIG_COUNT`/`GIT_CONFIG_KEY_n`/`GIT_CONFIG_VALUE_n` (no argv, so values never show in process listings):
- `credential.https://github.com.helper` = `` (reset the list)
- `credential.https://github.com.helper` = `!total-recall git credential-helper`

`credential-helper get` reads stdin attributes, maps `host` to a key (`github.com` → `github_token`; overridable with `auth map <host> <KEY>`, saved in plugin settings), reads it with `total-recall auth secret get <KEY>` (a CLI subprocess, never in an HTTP request path), and writes `username=x-access-token`, `password=<value>`, then `quit=true`. Unknown hosts write nothing. `store`/`erase` are ignored. Nothing is written to disk.

`auth setup` writes the same two entries to the node's global git config so raw git uses the store too, then verifies with `ls-remote` against a private repository; only after success does it remove `~/.git-credentials` (after showing its path) and the gh `git-credential` helper entries. `auth status` reports helper wiring, key presence and a live check, never a value.

## 3. CLI metadata and updates
`cli` collects: `git --version`, realpath of `command -v git`, install source (path under the Homebrew prefix → `brew`; `dpkg -S` owner → `apt`; `/usr/bin/git` with Xcode CLT → `apple-clt`; else `other`), `git version --build-options`, upstream latest from `git ls-remote --tags --refs https://github.com/git/git` (stable tags only, cached 24 h), release-notes URL `https://github.com/git/git/blob/master/Documentation/RelNotes/<version>.adoc`, versions behind, `checked_at`, node hostname.

It is saved per node as JSON in the plugin's state directory (`~/.agent/skills/total-recall/plugins-state/git/cli.json` or the location the plugin store provides) and as an SSSS event of type `git.cli_checked`, so the history of versions per node is queryable. `--all-nodes` runs `total-recall git cli --json` on each mesh node through `total-recall mesh exec` and merges the results.

`cli update` per installer: `brew upgrade git`; `apt` → `apt-get install --only-upgrade git` from the configured source (the git-core PPA on Ubuntu is Greg's decision); `apple-clt` → install Homebrew git when Homebrew exists, else report. Manifest task: `{ "intent": "Check and update the git CLI", "schedule": "17 6 * * *", "command": "cli update --scheduled", "placement": "per-node" }`. Failures exit 1 and raise an operator alert.

## 4. Gate
`gate.owned_commands` gets one pattern for all raw git, `(^|[;&|]\s*)git(\s+-C\s+\S+)?\s+\S`, mapped to `total-recall git <same command>`. The narrower existing patterns are replaced. Gates warn by default (invariants-4485a577).

## 5. Rename
- Owner: `plugin.json` id/name/command/card tag, `package.json` name, README, UI class and tag, specs, project folder names (archived folders keep theirs).
- Repository: local folder `~/github/tr-plugin-git`, GitHub repo `gregiteen/tr-plugin-git` (rename on Greg's word; GitHub redirects the old URL), registry entry, global plugin symlink `plugins/git`.
- Core: bundled copy directory and hashes in `scripts/scaffold-plugins.json`, `PluginsPage.tsx` default list and spec fixtures, `verify-memory-plugin-lifecycle.mjs`, plugin skill anti-patterns table. Core's tree carries another session's uncommitted work; only these lines change.
- Memory: edit rules that name `git-sentinel` (anti-patterns-753d56ff and the plugin system node) through `total-recall edit`.

## 6. Phase 2 and 3 building blocks
SSSS events (`git.snapshot`, `git.commit_context`, `git.push_approved`) in the repository's brain carry undo snapshots, commit context for `why`, and push approvals. The secret firewall gets fingerprints (HMAC with a per-node salt) from the auth plugin; values never leave the auth store. Fleet and `where` use mesh exec and the project registry.

## UNMERGED-01 (2026-11-12)

`src/ops/unmerged.mjs` owns the rule. Default branch: `refs/remotes/origin/HEAD`, else `main`, `master`, `init.defaultBranch`; both the local and origin refs count. Per branch: `rev-list --no-merges <tip> --not <default refs>` intersected with `git cherry <default> <tip>` `+` lines. Worktrees come from `worktree list --porcelain -z`; the primary checkout on the default branch is skipped (ongoing work there is `audit`/`fleet` territory). `fleet.mjs` exports `registeredPathState` (missing, not-a-repository, repository), used by fleet, where and unmerged. Never fetches. `secret-firewall.mjs` maps known stderr causes to fixed messages (`scanFailure`) and never forwards child output.

## Failure ownership

`git cli update --scheduled` returns the owner's failure and status code. The Automations scheduler uses that receipt for escalation. Manual CLI update retains its direct diagnostic and alert.

## Decision default integration

Keep the existing model-free Decision request. At the Git consumer boundary, interpret the structured Decision failure using recognized safe reasons. Unrecognized output keeps a generic Git error. An abstention with a usable JSON response takes the existing manual-review path. Git continues to evaluate the returned choice and confidence against its current gate.

## Exported Decision defaults and safe failure follow-up

Keep the existing Git allowlist and synchronize it with the Decision `run` failure catalog. The child controls only the reason code. Git substitutes its own fixed text, and unknown codes and malformed results retain the generic failure path.

## GIT-FLEET-01 — Registry reader and Mesh reports

The shared reader skips rows with `kind: global` and returns unique paths plus row diagnostics from either supported source. A usable list remains authoritative even if it includes malformed rows. Fleet and where include diagnostics in each node's existing `errors` array. Registered unmerged includes `registryErrors` when malformed rows occur. Both surfaces derive failure status from repository and registry errors.

Git reads the Mesh exec envelope when its process exits 0 or 1. It checks the embedded Git report shape and agreement between its Git status and the enveloped exit code. A well-formed partial report contributes peer repository rows and error details to the aggregate.

## GIT-WORKTREE-01 — Worktree inventory and sweep

Share Git porcelain parsing and read-only inspection between fleet and sweep. Group registered aliases by common Git directory for cleanup. Read the live origin HEAD and fetch exactly that branch for sweep, with automatic maintenance disabled and a pinned fetched commit for ancestry checks. Use strict reachability for automatic removal, so patch equivalence cannot discard unique history. Report the missing commit IDs and subjects and changed paths. Check ignored content, hidden index states, ongoing Git operations, locks, stash origin and the process table before deletion. Compare both commit and filesystem times against the idle threshold. Recheck actionable rows immediately before targeted Git removal. For absent registrations target the missing record individually to avoid repository-wide pruning of unrelated records. A post-command guard snapshots candidate branch tips for native merge and only cleans a linked checkout after its exact tip newly becomes reachable from the local default branch. Skip the idle interval for this explicit landing event. Protect worktrees backing registered or live state where local evidence cannot establish safety. Use the existing Automations and alerts interfaces and keep detailed apply reports in the host brain logs.

## GIT-WORKTREE-02 — Ignored path and stash reporting

Retain the existing Git status classification and let sweep inspect the ignored entries it already collects. Match the built-in directory basenames only on real directories and the Total Recall derived directories only at their documented root-relative paths. Read all values for `totalrecall.sweepDisposable` from the primary repository's effective Git config. Use positive root-relative path globs, with a trailing slash limiting the match to real directories. Descend through ignored directories that Git reports as a single entry so each otherwise-protected file can qualify independently through byte identity. Compare regular files without following symlinks. Preserve unreadable paths and nested Git checkouts. Re-evaluate checks immediately before native non-force removal.

Read the shared stash reflog independently of the removal checks. Match the recorded branch name and report the selector, immutable object ID and reflog subject. An unavailable stash inventory marks reporting incomplete without deleting or changing any stash. Check the worktree’s Git operation markers and report their age category while retaining the worktree. Keep origin pinning and detached status comparisons unchanged.

## Wrapper help for native commands

Answer wrapper `--help` before loading the operation registry or running passthrough guards. Respect the native `--` separator so a path named `--help` remains an operand.

## GIT-PROVISION-01
Git owner operation uses Auth credential privately in process and fixed GitHub API origin, redirect refusal, response identity and visibility verification. Preview digest binds canonical checkout, verified account, requested name and existing remote state. Apply rechecks preview, creates with auto_init:false, verifies private identity, proves no refs via authenticated Git, then adds origin only when none exists. Separate commit/push gates unchanged. Plugin Manager delegates to this operation rather than requiring gh login for resume.

## PM-DOCS-COMMIT-01
`src/ops/docs-guard.mjs` exports `guards = [{ name: 'docs', before: checkDocs }]` and `isProjectDocPath`. `checkDocs` runs on `commit` only, inspects the prospective index via `prospectiveCommit`, and checks the changed paths plus any committed `docs/projects` suite. Code paths that are not the five-document suite and not documentation fail when no project document changed. It mirrors the core preflight docs-first gate (`PM-DOCS-GATE-01`); the same path pattern is used in both.

## GIT-UNMERGED-UNBORN-01
When `defaultBranch(local)` finds no commit-backed candidate ref in `src/ops/unmerged.mjs`, inspect `symbolic-ref --quiet --short HEAD` and `for-each-ref --count=1 refs/heads refs/remotes`. When `HEAD` resolves a symbolic branch name and zero branch or remote refs exist, return `{ ...report, defaultBranch, unborn: true }` with `outstanding: 0`.
