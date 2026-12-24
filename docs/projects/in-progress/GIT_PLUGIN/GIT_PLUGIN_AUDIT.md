# GIT_PLUGIN — Audit

## GIT-SCHED-01 follow-up — December 5 cloud updater source

The cloud `cli update --scheduled` receipt `plugin-tasks:c4a18f49399804df5188` exited 1 at 06:17 UTC and classified its Git install source as `other` with no supported updater. That day's Mac mini Git schedule succeeded. The cloud receipt does not identify the actual binary or package owner.

## GIT-WORKTREE-03 — One root per node (2026-12-03)

Audit status: Complete. Git 2.4.1 passes arbitrary paths from both `worktree-create` and raw Git passthrough to Git. The sweep and fleet have no placement field. Git's porcelain lists this active dispatch in the system temp directory and Metaharness lists both a temp route and a sibling checkout. The existing .worktrees, Claude Code, and Codex directories were observed on the Mini. The live fleet inventory and baseline suite are running separately.

The integrity-checked Metaharness documentation reports that Codex exposes **Settings > Worktrees > Worktree root**. Claude Code can replace its default path through a user-settings `WorktreeCreate` hook, including CLI `--worktree`, subagent isolation, and background sessions. A custom hook replaces Git setup and changes cleanup handling. Neither integration should relocate an active native session. [Codex worktrees](https://learn.chatgpt.com/docs/environments/git-worktrees), [Claude Code worktrees](https://code.claude.com/docs/en/worktrees#replace-worktree-creation-with-a-hook), [Claude Code hooks](https://code.claude.com/docs/en/hooks#worktreecreate).

## Scheduled Git update follow-up (2026-12-01)

**GIT-SCHED-01.** The Mini's 14:54:59Z task receipt reports that the installer returned but Git remained behind. With system directories first, `git cli --json` identifies Apple Git 2.50.1, 15 stable releases behind. The regular scheduled invocation under the interactive PATH identifies Homebrew Git 2.56.1, zero behind. The update discovers a Homebrew install through Brew but verifies whichever Git still wins PATH. The fix is confined to the installer and version probe. It uses the documented [Homebrew formula prefix](https://docs.brew.sh/How-to-Build-Software-Outside-Homebrew-with-Homebrew-keg-only-Dependencies) and the existing Git and state contracts.

> **Project Prefix**: `GIT_PLUGIN`
> **Kanban State**: 🏗️ In Progress
> **Author**: Claude Code (Opus 5.5), Mac mini
> **Date**: 2026-11-09
> **Audit Status**: Complete
> **Audited commit**: e46c671 (tr-plugin-git-sentinel), working tree with the A-003 commit operation uncommitted

---

## Process note
The `commit` operation (`cli.mjs` `commitChanges`, its four specs, the `commit` subcommand and the `git commit` gate claim in `plugin.json`) was written on 2026-11-09 under the predecessor project `GIT_SENTINEL_CARD` (finding A-003, item GS-C01) before Greg widened the scope. It is carried into this project as Phase 1 work, not reverted. The predecessor's open items move to this tracker and its folder is archived with a successor pointer.

## 1. Scope and method
- Request (Greg, 2026-11-09): the git plugin is named `git`, never "sentinel"; it offers every command the git CLI has; it signs in through the auth plugin; it records metadata about the git CLI itself (version and so on) and keeps git updated; plus new features built on SSSS and Total Recall that other git tools lack.
- Repositories in scope: `tr-plugin-git-sentinel` (owner), Total Recall core references (`scripts/scaffold-plugins.json`, `scaffold/.agent/skills/total-recall/plugins/git-sentinel/`, `frontend/src/pages/PluginsPage.tsx` and its spec, `scripts/verify-memory-plugin-lifecycle.mjs`, `scaffold/.agent/skills/plugin/references/anti-patterns.md`), global memory rules naming `git-sentinel`, the global project registry.
- Out of scope: archived project records in Total Recall core (historical evidence keeps the old name); other plugins.
- Method: read `cli.mjs`, `plugin.json`, `cli.spec.mjs` whole; ran the owner suite; searched core source and memory for the old id; read the plugin task schema (`metadata.plugin.schema.json` `tasks`); read official git docs (gitcredentials, git-credential); queried upstream git tags; inspected git and sign-in on each mesh node; verified the stored GitHub token against the GitHub API without printing it.

## 2. Inventory
| Area | Path | Size | Authored / generated | Tracked in git |
|---|---|---|---|---|
| CLI | `cli.mjs` | 432 lines | authored | yes |
| CLI spec | `cli.spec.mjs` | 285 lines | authored | yes |
| Manifest | `plugin.json` | 140 lines | authored | yes |
| Card | `ui/card.js` | 637 lines | authored | yes |
| Card test | `test/card-logic.test.mjs` | 17 lines | authored | yes |
| Bundled copy | core `scaffold/.agent/skills/total-recall/plugins/git-sentinel/` | 8 files, hashed in `scripts/scaffold-plugins.json:123-130` | copy of owner | yes (core) |
- Entry point: `cli.mjs` `run(argv)`; the global plugin folder entry `~/.agent/skills/total-recall/plugins/git-sentinel` is a symlink to this checkout.
- Repository visibility: GitHub `gregiteen/tr-plugin-git-sentinel`, PRIVATE (matches invariants-f33a3be3).

## 3. Runtime surface
### Commands
| Command | Effect | File | Notes |
|---|---|---|---|
| `audit` | read | `cli.mjs` collectAudit | branch, dirty counts, upstream, stash, head |
| `diff [--patch] [--cached] [--base]` | read | `cli.mjs` run | |
| `identity` | read | `cli.mjs` collectIdentity | exits 1 on missing or machine-derived email |
| `commit` | write | `cli.mjs` commitChanges | added 2026-11-09 (A-003) |
| `worktree list/create/remove` | read/write/destructive | `cli.mjs` worktreeOperation | |
- Every other git command (git 2.52.0 lists 170 with `--list-cmds=main,others,nohelpers`) is unavailable through the plugin.
- Gate claims (`plugin.json` gate.owned_commands): `status`, `stash list`, `diff --stat`, `config user.*`, `log %ae/%an`, and now `commit`. All other raw git passes the gate unclaimed.
### Scheduled jobs
None. The manifest schema supports `tasks` (5-field cron, `placement: per-node|selected-node`) run by the daemon and observed through user-automations.
### Environment variables
| Variable | Read at | Purpose | Source |
|---|---|---|---|
| `LC_ALL`, `GIT_OPTIONAL_LOCKS`, `GIT_TERMINAL_PROMPT` | `cli.mjs` git() | deterministic, non-interactive git | set by the plugin |

## 4. Data and state
| State | Location | Format | Writer | Personal data? | Synced? |
|---|---|---|---|---|---|
| Repository state | each repo's `.git` | git | git | author names/emails | via remotes |
| Git CLI metadata | none recorded | — | — | no | — |

## 5. Integrations
| Service | Credential | Where it comes from today | Used at |
|---|---|---|---|
| GitHub over HTTPS (Mac mini) | gh OAuth token | `gh auth git-credential` helper in `~/.gitconfig` for github.com and gist.github.com; `osxkeychain` globally | every fetch/push |
| GitHub over HTTPS (droplet) | plaintext token | `credential.helper store` with `/root/.git-credentials`; gh logged in via `/root/.config/gh/hosts.yml` | every fetch/push |
| GitHub over HTTPS (MacBook) | none configured globally | — | — |
| Auth store | `github_token` | global auth store; unbound (no repos, no tags) | not used by git |
- `github_token` verified 2026-11-09: HTTP 200 as `gregiteen`, OAuth token, scopes `gist, read:org, repo, workflow`, no expiry header. Same scopes as the gh login.
- Git credential protocol (git-scm.com/docs/gitcredentials, /docs/git-credential): a helper named `foo` runs as `git credential-foo <get|store|erase>`; `!`-prefixed values run as shell; an empty value resets the helper list; helpers are tried in order and the first username+password wins; `quit=true` stops further helpers; `get` writes `key=value` lines; unsupported actions are ignored silently.

## 6. Security and privacy
- The droplet keeps a GitHub token in plaintext at `/root/.git-credentials` and another in `/root/.config/gh/hosts.yml`. This conflicts with the one-store rule.
- The Mac mini's token lives in gh's keyring, outside the auth store, so rotation in the auth store does not reach git.
- `ssss-projects` history publishes 9 commits under `gregoryiteen@Gregorys-Mac-mini.local` (machine address), found by `identity`.
- Passthrough risk: forwarding arbitrary argv to git must use `execFile` without a shell, and must never print credentials (`-c credential.helper=...` values, URLs with embedded tokens).

## 7. Standing-rule conflicts
| Rule | Conflict | Evidence | Finding |
|---|---|---|---|
| invariants-45e4311a (plugin is `git`, every command, auth sign-in) | named `git-sentinel`, 6 commands, no sign-in | `plugin.json` id, VERBS | A-101, A-102, A-103 |
| invariants-5a8e113b (record git CLI metadata, keep git updated on every node) | nothing recorded, nodes behind | §10 | A-104 |
| anti-patterns-753d56ff (use git-sentinel, add missing capability to the owner) | commit missing, agent used raw git | ssss-projects d3533c1 | A-003 (predecessor) |
| never-ask-for-a-secret / one store | tokens in gh keyring and droplet plaintext | §5, §6 | A-105 |
| invariants-f1e68fca (host-state plugins work fleet-wide) | single-machine only | `cli.mjs` | A-104 |
| invariants-b6e8fcac (no generated manifests) | none; manifest stays hand-written | — | shapes A-102 design |

## 8. Quality baseline
- Host: Mac mini, `npx vitest run` in the owner checkout, 2026-11-09T17:14Z.
- Snapshot: e46c671 plus uncommitted A-003 commit work and compiled-surface/OpenWiki refreshes from other sessions.
- Result: 2 files, 17 tests passed, exit 0 (13 pre-existing plus 4 new commit specs).
- No lint or type step is configured.
- Coverage gaps: no passthrough, no sign-in, no fleet scope.

## 9. Debt and dead code
- `worktree` compatibility verb duplicates `worktree-list|create|remove`.
- Bundled core copy is a second copy of the plugin definition hashed in core (`scripts/scaffold-plugins.json`); it must follow the rename.

## 10. Deploy and operations
| Node | git | Installed by | Latest available there | Upstream latest |
|---|---|---|---|---|
| Mac mini | 2.52.0 | Homebrew (`/opt/homebrew`) | 2.56.0 (`brew info git`) | 2.56.0 (`git ls-remote --tags https://github.com/git/git`, 2026-11-09) |
| Droplet (`portfolio-site`) | 2.51.0 | apt, Ubuntu 25.10 (`1:2.51.0-1ubuntu1`) | 2.51.0 (no newer candidate) | 2.56.0 |
| MacBook | 2.39.2 | Apple Git-143 (Xcode CLT) | — | 2.56.0 |
- The plugin ships through the global plugin folder (symlink on the Mac mini) and core's bundled copy for new installs. Rollback: the previous commit of the owner repo.

## 11. Content and product fit
The plugin reports hygiene well but cannot perform git work, so agents bypass it. Greg wants the opposite: one git entry point that does everything, signs in from the store, and adds checks no other tool can.

## 12. Findings register
| ID | Severity | Finding | Evidence | Impact | Recommendation | Disposition |
|---|---|---|---|---|---|---|
| A-101 | P1-high | Plugin is named `git-sentinel` | `plugin.json:3`, repo name, core copy, rules | contradicts Greg's naming | rename id, command, repo, core copy, rules to `git` | fix in this project |
| A-102 | P0-critical | Only 6 of git's commands are available; gate claims only 6 raw patterns | `cli.mjs` VERBS; gate.owned_commands | agents run raw git and skip every check | passthrough of every git command; gate claims all raw `git` | fix in this project |
| A-103 | P0-critical | Git does not sign in through the auth store | §5 | rotation misses git; tokens stored outside the store | plugin is git's credential helper reading `github_token` | fix in this project |
| A-104 | P1-high | No record of the git CLI itself; every node is behind upstream | §10 | stale git across the mesh, unnoticed | `cli` metadata command per node plus scheduled update check and upgrade | fix in this project |
| A-105 | P1-high | Plaintext token on the droplet (`/root/.git-credentials`) | §6 | secret outside the store | replace with the plugin helper; remove the file after verified sign-in | fix in this project |
| A-106 | P2-med | Machine-address commits published in ssss-projects | `identity` | personal machine name in history | fleet identity report; rewrite needs Greg's decision | report; rewrite only on Greg's word |
| A-003 | P0-critical | No commit operation (predecessor finding) | ssss-projects d3533c1 | raw git commit | done in working tree; verify installed | carried in |

## 13. Impact on the requested change
| Requested change | Shaped by | Findings |
|---|---|---|
| Rename | core bundled copy and hashes, registry path, symlink, GitHub repo name | A-101 |
| Every command | no-shell execFile, gate claim breadth, push rules | A-102 |
| Sign-in through auth | credential protocol, per-node store (droplet has its own store) | A-103, A-105 |
| CLI metadata and updates | per-node installers differ (brew, apt without a newer candidate, Apple CLT) | A-104 |

## 14. Decisions
| Question (owner only) | Recommended default | Answer |
|---|---|---|
| Metadata scope | about the git CLI itself, not per command | Greg, 2026-11-09: the CLI itself (version etc.) |
| Droplet upgrade source (apt has no newer git on Ubuntu 25.10) | Ubuntu git-core PPA, applied by the plugin's update command | open |
| Rename the GitHub repo to `tr-plugin-git` | yes; GitHub redirects the old URL | open |
| Rewrite history to remove machine-address commits | no; report only | open |

## Completion checklist
- [x] Sections 1–14 filled
- [x] Baseline tests run before further changes, results in section 8
- [x] Every finding has a severity and a disposition
- [x] `Audit Status` set to Complete and the audited commit recorded

## UNMERGED-01 — Work that never reached the default branch (2026-11-12)

Nothing reported branches or worktrees whose work was not in the default branch. `fleet` flagged only clean linked worktrees with a HEAD older than 30 days. Total Recall's drawer UI sat on the unpushed branch `codex/plugin-workspaces` with 256 uncommitted paths in a worktree for four days, beside about 35 plugin worktrees (mostly detached HEADs with uncommitted changes), and no status showed it. A sweep of the 64 registered paths on the Mac mini finds 47 such branches and worktrees in about 37 repositories.

Two defects were found while landing it. `secret-firewall.mjs` caught every failure as "Secret firewall could not complete", hiding the cause (here, auth turned off for the worktree's project brain). `fleet` reported registered brains that are not git repositories (personal workspace brains, plain folders: 15 on the Mac mini) as unavailable repositories, so it could never report ok.

## 2026-11-30 duplicate scheduled Git alert audit

The Git owner emits a direct alert when its updater fails. The scheduler also observes the same failure and emits an alert. On the cloud node the paired Telegram receipts were 7337 and 7338. The Mac mini now resolves current Git through Homebrew. The cloud node still resolves an unmanaged Git at `/usr/local/bin/git` and the owner has no supported updater for it.

## Decision default integration (2026-12-01)

`src/ops/resolve.mjs` submits both sides and their commit intent to `total-recall decision run --json` without a model override. `src/lib/context.mjs` discards all failing child stdout and stderr. The unconfigured installed Decision command exits 2, so a real conflict currently hides the actionable configuration failure behind a generic message. The Mac mini Auth owner lists the shared OpenRouter key. OpenRouter documents typed choice and confidence in its Decisions API. [Decisions API](https://openrouter.ai/docs/guides/features/decisions)

The Mac mini baseline passed 146 tests across 19 files.

## Exported Decision defaults and safe failure follow-up

On the released Git plugin, a real temporary merge conflict with `DECISION_TIMEOUT=invalid` produced only `Total Recall decision failed`. Decision itself exited 2 with `Invalid decision timeout` and no error code. Git currently translates a fixed set of owner codes and suppresses raw output. The missing-profile behavior and live conflict preview already work.

## GIT-FLEET-01 — Registered repository scans (2026-12-02 UTC)

On the Mac mini, `total-recall brain list --json` returned 76 project rows with absolute paths and one global row with `path: null`. Installed Git 2.3.8 returned exit 1 and only `Project registry contains an invalid repository path` for both `fleet --json` and `unmerged --registered --json`. The shared reader rejects the whole list as soon as one path fails validation. This hides repository state even when Core returns a valid list.

The Mesh `exec --json` CLI prints an envelope with the remote command's `exitCode` and `stdout`, then sets its own exit status to that same code. Git rejects a partial report at both boundaries. Fix discovery and report decoding in the Git owner. Verify with Core's live list and real Git worktrees. The Git worktree porcelain format and Node's absolute-path API define the local interfaces. [Git worktree](https://git-scm.com/docs/git-worktree.html#_porcelain_format) · [Node.js path API](https://nodejs.org/api/path.html#pathisabsolutepath)

## GIT-WORKTREE-01 — Linked worktrees accumulate (2026-12-02)

The Mac mini has 12 GiB available. The operator's earlier inventory found 26 linked registrations, three missing directories. The installed 2.3.9 registry fix already returns valid rows. Fleet still filters out healthy and recent worktrees and lacks per-tree process, size, and commit information. There is no cleanup task. The plugin delegates merge to native Git and exposes post-command guards. Baseline: all 156 tests in 19 files passed on the Mini.

Reviewed the Git worktree, status, fetch, ls-remote and stash manuals and the upstream worktree removal implementation. Native non-force removal protects ordinary dirty state but removes ignored files too. The System Monitor owner uses procfs on Linux and lsof and ps on macOS. Automations supports per-node manifest placement and saves task receipts. System Monitor stores detailed cleanup reports under the brain logs directory and sends through operator-alerts. Existing linked Git installation resolves to the owner checkout.

## GIT-WORKTREE-02 — Ignored files and shared stashes (2026-12-03 UTC)

The operator's 01:38 UTC inventory kept 22 of 22. The installed 2.4.0 scan at 01:48 UTC independently kept 18 of 18. `classify` treats every ignored path alike, and stash matching uses a shared base and checkout reflog as a removal veto. A real temporary repository on the Mac mini verified that native, non-force removal deletes an ignored file with its linked worktree, while a stash created in that linked checkout remains listed and applies from the primary checkout with the original payload. The clean 2.4.0 owner baseline passed its configured full gate (run `b1ea0a92-4e93-4693-863c-ca057363edb3`). [Git worktree and shared refs](https://git-scm.com/docs/git-worktree#_refs) · [Git stash](https://git-scm.com/docs/git-stash)

Core's scaffold ignore file and memory reference identify `memory-derived/` as rebuilt from canonical vault documents. Core's root ignore file identifies `.agent/memory-derived/` and `.vitest-tmp/`, and Code Quality's `core/state.mjs` and runner identify the repository-local generated reports. Core's confined-memory broker and the SSSS event store treat persisted event bytes as canonical. The observed `vault/runtime` and `vault/.events` belong to an application's SSSS store. Its runtime sources persist proposals, visitors, configuration, published content and event receipts there. The observed checkout has two runtime configuration records and an event log. These names alone cannot establish that the files are regenerable. Apply the same proof of byte identity or explicit configuration as for other private paths.

The idle lesson-retention worktree has only a `REBASE_HEAD` marker from 2026-11-29 20:16 UTC, no detected worktree process and no Git status changes. The detached financial-data-integrity checkout has HEAD exactly equal to the freshly fetched origin default `5589041dfeb887cd8772466070393e48f73ccdf9`. Git status independently compares staged and unstaged state to that checkout's own HEAD and index and reports 100 files.

The shared Git plugin resolves to the Mac mini owner checkout and to existing global Git installs on the cloud and MacBook. All peers expose the hourly task. No release tag `v2.4.1` exists at the start of this work.

## Wrapper help for native commands

The Total Recall 3.52.26 sandbox help audit failed on `git diff --help`, `git push --help` and `git worktree --help`. Each invocation entered Git passthrough and tried to spawn the native binary.

## GIT-PROVISION-01 — Auth-backed private remote creation
Plugin Manager's managed creator requires a separate gh session despite verified Git/Auth remote reads. Existing local scaffolds cannot resume remote provisioning. GitHub official REST docs https://docs.github.com/en/rest/repos/repos and https://docs.github.com/en/rest/users/users specify GET /user, GET /repos/{owner}/{repo}, POST /user/repos with private:true; private creation requires repo scope or appropriate administration/repository creation permission. Git owner already reads github_token via Auth for live visibility. Reuse that transport boundary; do not export credentials or upload code.

## PM-DOCS-COMMIT-01 — commit-time documentation guard (2026-12-18)

Greg asked for a commit check that the project was documented. The Git plugin owns every commit, so the guard lives in `src/ops/docs-guard.mjs` and is auto-discovered with the other guards. It refuses a commit when code files changed but no Project Manager document (`docs/projects/<state>/<PROJECT>/` AUDIT|PRD|ARCHITECTURE|DEVELOPMENT_PLAN|PROJECT_TRACKER) was updated; a repository with no `docs/projects` suite is not held. Commit that touches both code and a project doc passes. Evidence: `docs-guard.spec.mjs` 6 tests; full gate 206/206.

## GIT-UNMERGED-UNBORN-01 — Unborn repositories in fleet and unmerged (2026-12-24)

Newly initialized registered repositories with zero commits (`tr-plugin-publisher`, `concrete-image`, `tr-plugin-apify`, `tr-plugin-x`) report `headState: unborn` in `git audit`, where `HEAD` is a symbolic ref (`refs/heads/main` or `refs/heads/master`) without any commit object yet. `inspectUnmerged` in `src/ops/unmerged.mjs` previously required `${ref}^{commit}` on a default branch, failing those four repositories with `No default branch` in `total-recall git unmerged --registered` and marking them `unavailable (unmerged)` in `total-recall git fleet`.
