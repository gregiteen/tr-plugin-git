# GIT_PLUGIN — Product Requirements

## GIT-SCHED-01 follow-up — December 5 cloud updater source

A scheduled Git run must identify the selected binary and its supported update source. An intentionally unmanaged binary reports actionable status, and supported host updates record the binary version and actual outcome.

## GIT-WORKTREE-03 — Shared placement

Require one node-local root for managed worktrees, with a name-only create command and machine-readable root and path. Guard raw Git worktree additions against paths outside the root. Keep move and remove available. Label every linked checkout in fleet and sweep, including those created independently by a desktop app. Relocation previews by default, preserves contents and refs through non-force Git move, and leaves active, operation-blocked, conflicting, stale, and unverified entries with reasons. Provide a safe job-end removal operation for Metaharness. Configure the native tools through their respective settings when supported.

## GIT-SCHED-01

Git maintenance must check and verify the installation it actually updates. On macOS, a discoverable Homebrew-managed Git takes precedence for maintenance when the shell resolves the Apple CLI Tools Git. Plain metadata continues to show the executable selected by PATH.

> **Project Prefix**: `GIT_PLUGIN`
> **Kanban State**: 🏗️ In Progress
> **Author**: Claude Code (Opus 5.5), Mac mini
> **Date**: 2026-11-09
> **Based on audit**: GIT_PLUGIN_AUDIT.md (Complete)

## 1. Summary
One git entry point for every agent and every machine: `total-recall git`. It runs every git command, signs in from the auth store, records and updates the git CLI on every mesh node, and adds checks and context no other git tool has, built on SSSS events, the auth store, the mesh and memory.

## 2. Requirements

### Phase 1 — what Greg asked for (A-101..A-105, A-003)
- **R1 Name.** Plugin id and command `git`; repo `tr-plugin-git`; card tag `tr-git-card`; no "sentinel" in active code, docs, rules or the core bundled copy. Archived history keeps its old wording.
- **R2 Every command.** `total-recall git <command> [args]` runs the installed git with the same arguments, stdin, stdout, stderr, TTY and exit code, for all of git's commands. Plugin operations (`audit`, `identity`, `cli`, `auth`) take precedence only where git has no command of that name; `commit` and `push` keep git's own flags and add checks before running.
- **R3 Gate.** The gate claims every raw `git …` call and names the `total-recall git` equivalent.
- **R4 Commit checks.** Refuse a missing or machine-derived identity, unresolved conflicts and a detached HEAD before git runs; then run git's own `commit` with the caller's arguments; hooks run; never push.
- **R5 Sign-in through auth.** The plugin is git's credential helper. `get` returns the credential mapped to the host (default `github.com` → `github_token`) from the one auth store; `store`/`erase` are ignored (the auth store is the only place to change it). Plugin-run git always uses the helper; `total-recall git auth setup` makes raw git on the node use it too and removes plaintext stores (`~/.git-credentials`) only after a verified sign-in. `auth status` proves sign-in with a live read against the remote, never printing a secret.
- **R6 CLI metadata.** `total-recall git cli` records the git CLI itself on each node: version, resolved path, install source (Homebrew, apt, Apple Command Line Tools, other), build options, latest upstream release (git/git tags), release-notes link, versions behind, and when it was checked. It is saved per node and readable with `--json`; `--all-nodes` reads every mesh node.
- **R7 Keep git updated.** `cli update` upgrades git through the node's installer; a per-node scheduled task runs the check and the update daily, and reports what it could not update. Drift is never silent.

### Phase 2 — safety and fleet
- **R8 Secret firewall.** Before commit and push, compare the staged diff and outgoing commits against fingerprints of every value in the auth store; refuse on a match, naming the key, never the value.
- **R9 Undo.** Before destructive commands (`reset --hard`, `checkout -- <paths>`/`restore`, `clean`, `branch -D`, `stash drop|clear`, `rebase`, `filter-branch`, `update-ref -d`), snapshot refs and the working tree and record an SSSS event; `git undo [<event>]` restores it.
- **R10 Force-push guard.** `push --force` becomes `--force-with-lease`; deleting a remote branch needs `--reason`, recorded.
- **R11 Rules at commit and push.** Refuse workflow files (`.github/workflows`), internal project records in public repositories, machine identities, and pushes without a recorded go-ahead; push takes the whole repository.
- **R12 Fleet.** `git fleet` reports dirty, unpushed, behind, diverged, stale stashes and abandoned worktrees across every registered repository on every node. `git where <commit>` lists the machines, checkouts and deploys that contain a commit.

### Phase 3 — context and agents
- **R13 `git why <file>:<line>`.** Blame plus the session, tracker item, decision and rules recorded at commit time.
- **R14 Session-grouped commits.** Group a dirty tree into commits by the agent session that wrote each change; warn when two sessions touch the same lines.
- **R15 Intent messages.** Draft commit messages from the tracker item, diff and action log, with attribution lines.
- **R16 Memory on commit.** Feed the repository's memory and OpenWiki refresh from commits.
- **R17 Agent bisect.** `git bisect run` driven by the repository's code-quality gates through Metaharness.
- **R18 Conflict help.** Propose resolutions from both sides' recorded intent through the decision plugin; apply only on approval.
- **R19 Hand-off bundle.** Pack a branch, its tracker and related memory as one SSSS bundle.

## 3. Non-goals
- No per-command metadata catalog (Greg, 2026-11-09).
- No push, deploy or history rewrite without Greg's word.

## 4. Acceptance
- R2: every name in `git --list-cmds=main,others,nohelpers` runs through `total-recall git` with identical exit codes on a fixture repo.
- R5: `total-recall git ls-remote` against a private repository succeeds on the Mac mini, the droplet and the MacBook with no gh login and no plaintext file.
- R6/R7: `cli --all-nodes --json` shows every node, and after `cli update` each node reports 0 versions behind or a stated reason.

## UNMERGED-01 (2026-11-12)

`total-recall git unmerged [--registered] [--json]` lists local branches with commits the default branch lacks (rebased or cherry-picked commits count as landed), linked worktrees with uncommitted changes, and detached worktrees with commits on no branch. Stale worktree records and branches kept on purpose (`totalrecall.keepBranch`) are shown, not counted. Its JSON is `{ ok, outstanding, summary, repositories }`; the plugin declares it as `startup_check`, so core shows it in `startup check` and `brief`. `fleet` rows carry the unmerged count. The firewall names its failure cause without quoting child output. A registered folder that is not a git repository is marked `notRepository` and is not a failure; a registered path that is gone is.

## Scheduled update escalation

The scheduler owns scheduled upgrade failures. Keep the existing manual update diagnostic and alert. Preserve the cloud Git configuration until a managed source is selected.

## Decision default integration

- GIT-DEFAULT-1. Resolve must inherit the Decision plugin’s default profile and keep preview as the default operation.
- GIT-DEFAULT-2. For expected Decision failures, surface the actionable owner reason from its JSON contract. Arbitrary child output and potential secret values must remain private.
- GIT-DEFAULT-3. Verify error handling in the owner suite and make a temporary two-sided text conflict to prove that live preview returns a choice and confidence without changing the worktree or index.

## Exported Decision defaults and safe failure follow-up

GIT-DEFAULT-4. Preserve every safe code emitted by Decision's `run` command as an actionable fixed-text reason, including invalid timeouts. Suppress raw error text, stdout and stderr from failed child calls.

## GIT-FLEET-01 — Registered repository scans

- Scan every unique valid absolute repository path. The global brain is valid registry data and has no repository to scan.
- Keep supported legacy JSON shapes and the registry-file fallback. Report each malformed row with its name or supplied path when available and its one-based row number.
- Return valid repository results alongside errors in text and JSON for `fleet`, `where`, and `unmerged --registered`. Partial scans exit 1. Preserve existing results for valid repositories, missing folders and folders outside Git.
- Keep reports from peers that return valid partial Git results through Mesh. Report failed commands and malformed replies as unavailable.

## GIT-WORKTREE-01 — Automatic cleanup

Report every registered linked worktree with branch, missing commit count, dirty file count, latest commit, process use, size and existence. Skip malformed registry rows with diagnostics. Sweep previews by default and requires explicit apply. Fetch the origin default branch before removing anything in a repository. Keep active, recent, dirty, unmerged, stashed, locked or uncertain trees. Prune absent stale records without losing detached commits. Keep all branch refs and use only non-force Git removal. When Git lands a branch through the plugin merge command, remove its clean, unused linked checkout in the same operation. Run hourly on each node through Automations and send notices only for worktrees older than seven days that retain unmerged or uncommitted changes. Ship the tested release to the Mini, cloud and MacBook and record the actual cleanup and disk evidence.

## GIT-WORKTREE-02 — Remove eligible worktrees with rebuildable files

- Exempt explicitly named build/cache directories at any depth, regular `.DS_Store` files, verified root-relative Total Recall derived paths, matching `totalrecall.sweepDisposable` patterns and regular ignored files with byte-identical files at the same primary-checkout path. Keep other ignored paths and show a bounded path sample. Preserve real project documents, scratch, local settings, and vault records unless they qualify independently.
- A repository stash does not veto removal. Reports show stashes whose recorded branch matches a removed linked branch, including a retrievable object ID.
- Report operation markers older than 24 hours as possibly stale when no worktree use is detected. Keep trees with both current and possibly stale markers. Preserve the existing checks for unpushed commits, dirty files, active use, recency, locks and unverified safety. Report detached commit reachability against the verified origin default, separately from changes against the checkout’s own HEAD and index.
- Release and verify the installed owner on the Mac mini, cloud and MacBook. Run a native non-force apply on the Mini and report removed and retained paths, keep reasons, outstanding commits and changes, and the before and after disk readings.

## Wrapper help for native commands

The wrapper must show help for its declared diff, push and worktree operations when asked with `--help`. Preserve native Git short usage, explicit `git help <command>` and ordinary operational arguments.

## GIT-PROVISION-01
Terminal-only preview/apply for an explicitly selected registered checkout with matching repository basename. Verify authenticated user and exact private repository identity. Create only an empty private repo, or attach an existing verified empty private repo after explicit preview. Never replace an existing different origin, attach nonempty remote, or push. If provider or local binding fails, report resumable status, not success.

## PM-DOCS-COMMIT-01
A commit must be refused when it changes code but leaves the owning project's documents untouched. The guard fires on commit only, never on push, and does not hold a repository that has no `docs/projects` suite. The refusal names the code paths and the five-document suite so the agent can fix and retry.

## GIT-UNMERGED-UNBORN-01
An unborn Git repository (symbolic `HEAD` with zero branch or remote refs) holds no commits outside its unborn default branch and must report `unborn: true`, `defaultBranch`, and `outstanding: 0` without error in `git unmerged` and `git fleet`. Repositories with commits on non-default branches and no identifiable default branch continue to fail closed.
