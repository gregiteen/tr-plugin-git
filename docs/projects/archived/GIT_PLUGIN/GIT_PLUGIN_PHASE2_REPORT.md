# Phase 2 delivery

Date: 2026-11-09. Agent: Codex. Scope: R8–R12 in this checkout.

## Result

Five feature modules and their adjacent specs are present:

| Requirement | Module | Entry points |
| --- | --- | --- |
| R8 | `src/ops/secret-firewall.mjs` | `secret-firewall` guard |
| R9 | `src/ops/undo.mjs` | `undo` guard; `undo` operation |
| R10 | `src/ops/force-push.mjs` | `force-push` guard |
| R11 | `src/ops/rules.mjs` | `rules` guard; exported `checkedCommit(args, ctx)` adapter |
| R12 | `src/ops/fleet.mjs` | `fleet` and `where` operations |

`src/ops/_support.mjs` holds the shared CLI, state, index and outgoing-commit adapters. Vitest now collects the adjacent specs. The test setup routes auth, gh, registry and mesh calls to fixture executables. Each test uses a temporary state directory. Tests use the real native PluginStateStore and real Git repositories. No test changes the host auth store or global Git config.

Final verification: `npx vitest run` passed 7 files and 57 tests. Exit status: 0. Duration: 41.42 seconds. `total-recall git-sentinel diff --check` passed. No lint or type gate is configured in this package.

## Required host integration

The shared CLI runs guards only on its passthrough path. Its checked `commit -m ...` branch calls `commitChanges` directly. That branch still bypasses the new guards. This batch leaves `cli.mjs` unchanged, as required.

Use the exported `checkedCommit(args, ctx)` adapter for that branch, or run the guards after staging and before `commitChanges`. The adapter has specs for secret refusal after staging and for existing staged files outside the requested paths. Passthrough commit protection has a real CLI registry spec.

Do not register a second `commit` feature operation. The current host intercepts feature-operation help and changes `commit -h` from Git's status 129 to status 0. The existing CLI suite verifies that behavior.

Add `src/` to the package's `files` list before publishing. The current list omits the new modules. This batch leaves `package.json`, `plugin.json`, `README.md`, `cli.mjs` and `cli.spec.mjs` unchanged. No commit or push was made.

## Behavior and limits

- Auth reads use `total-recall auth secret list --json` and `get <key> --json`. Values of at least eight characters become SHA-256 fingerprints. The check retains only key names, byte lengths and hashes. Each check reloads them to observe rotation. Failures refuse the command without forwarding auth output.
- The firewall scans the staged diff, raw staged blobs, outgoing commit metadata and raw outgoing blobs. It scans older outgoing commits even when a later commit removes the value. It scans all local branches and tags against the selected remote. This conservative scope can refuse an unrelated unpublished branch. It does not fetch.
- Commit guards build a private prospective index for `-a` and path arguments. A refusal leaves the real index unchanged. Interactive commit staging and stdin pathspecs require staging first, because content created after a guard runs cannot be checked by that guard.
- Undo saves refs, HEAD, tracked changes from `stash create`, untracked files and the stash stack. `clean -x` also saves ignored files. Private refs pin the objects against garbage collection. SSSS events contain object ids and command names, not file contents or arbitrary command arguments. Undo first saves a recovery snapshot. A snapshot failure refuses the destructive command.
- Force flags and forced refspecs become leases. `--mirror` is refused because it can delete refs outside the explicit deletion guard. A deletion reason is recorded as a request before Git runs. A later refusal or Git failure does not mean the deletion occurred.
- Visibility comes from `gh repo view --json visibility`. The SSSS cache expires after 24 hours and is bound to a fingerprint of the origin URL. It never stores the URL, which can contain a credential. Unknown visibility refuses internal project records.
- Fleet uses the registry CLI or the registry file. Missing repositories and nodes remain errors. Sync counts use local remote-tracking refs. No upstream means unknown counts. Stashes older than 30 days are stale. Missing or prunable linked worktrees are abandoned. An unlocked, clean worktree with a HEAD older than 30 days is only a candidate.
- `where` checks every mesh node by default. It reports object presence, containing refs and containing checkouts separately. It accepts a hexadecimal commit object id. `--local` stops remote recursion.
- Shared startup reported `server-process-unverified`. The daemon and SSSS tooling were available. The suite does not certify live auth, gh or mesh provider readiness.

## Verified references

- [Git stash](https://git-scm.com/docs/git-stash): `stash create` makes a commit object. Tracked changes need a separate untracked-file snapshot for `clean` recovery. `stash apply --index` restores staged state.
- [Git push](https://git-scm.com/docs/git-push): forced refspecs use `+`. A force lease checks the expected remote ref.
- [GitHub repository view](https://cli.github.com/manual/gh_repo_view): `visibility` is an available JSON field.
- Local owner contracts: auth `src/cli-secret.mjs`, mesh `src/cli/mesh.mjs`, core `src/core/plugin-state-store.mjs`, and Stripe `cli.mjs` `nativeLedger`.

## Manifest entries

Guard-only modules need no new subcommand. The host loads their `guards` exports. Add these three operations to `cli.subcommands`:

```json
[
  {
    "name": "undo",
    "description": "Restore an undo snapshot, or list saved snapshots",
    "effect": "write",
    "args": [
      { "name": "event", "type": "string", "label": "Snapshot event id", "positional": true },
      { "name": "list", "flag": "--list", "type": "boolean", "label": "List snapshots" },
      { "name": "json", "flag": "--json", "type": "boolean", "label": "JSON output" }
    ]
  },
  {
    "name": "fleet",
    "description": "Report repository state on this node or every mesh node",
    "effect": "read",
    "args": [
      { "name": "allNodes", "flag": "--all-nodes", "type": "boolean", "label": "Include every mesh node" },
      { "name": "json", "flag": "--json", "type": "boolean", "label": "JSON output" }
    ]
  },
  {
    "name": "where",
    "description": "Find machines and checkouts that contain a commit",
    "effect": "read",
    "args": [
      { "name": "commit", "type": "string", "label": "Commit object id", "required": true, "positional": true },
      { "name": "local", "flag": "--local", "type": "boolean", "label": "Inspect this node only" },
      { "name": "allNodes", "flag": "--all-nodes", "type": "boolean", "label": "Include every mesh node" },
      { "name": "json", "flag": "--json", "type": "boolean", "label": "JSON output" }
    ]
  }
]
```

Update the existing `push` entry. Keep the existing `commit` entry and add the secret and repository checks to its description after wiring the checked-commit branch.

```json
{
  "name": "push",
  "description": "Push after secret and repository checks; use leases for force and record reasons for remote branch deletion",
  "effect": "write",
  "args": [
    { "name": "args", "type": "string", "label": "Git push arguments", "positional": true },
    { "name": "reason", "flag": "--reason", "type": "string", "label": "Remote branch deletion reason" }
  ]
}
```

## README sections

The sections below are ready to copy after the checked-commit branch is wired. Keep `git-sentinel` until the namespace rename is installed.

### Secret firewall

Commit and push checks compare content against SHA-256 fingerprints from the auth store. A match refuses the command and names the key. Values never appear in the refusal. Values shorter than eight characters are excluded. Auth or scan failures refuse the command.

### Undo destructive commands

The plugin saves a snapshot before destructive Git commands. It saves refs, HEAD, the index, tracked changes, untracked files and the stash stack. A snapshot failure refuses the command.

```sh
total-recall git-sentinel undo --list
total-recall git-sentinel undo
total-recall git-sentinel undo <event>
```

Undo restores the selected snapshot for the current worktree. It saves the current state first, so that state remains recoverable.

### Force pushes and branch deletion

`push --force`, `push -f` and forced refspecs use `--force-with-lease`. Remote branch deletion requires a reason. The plugin records the reason and removes the option before Git runs.

```sh
total-recall git-sentinel push --delete origin topic --reason "Topic merged"
total-recall git-sentinel push origin :topic --reason "Topic merged"
```

### Commit and push rules

The plugin refuses workflow files under `.github/workflows`. It refuses internal records under `docs/projects` in public repositories. It refuses machine-derived author and committer identities. It checks outgoing history, including commits that later commits replace or remove.

### Fleet and commit location

```sh
total-recall git-sentinel fleet --json
total-recall git-sentinel fleet --all-nodes --json
total-recall git-sentinel where <commit-object-id> --json
```

Fleet reports dirty, unpushed, behind and diverged state for each registered repository. It also reports stale stashes and abandoned worktrees. Counts use local refs. Missing upstreams have unknown counts. Missing repositories and nodes produce a nonzero status.

`where` reports the machines, refs and checkouts that contain a commit. It checks every mesh node by default. Use `--local` to inspect only this node.
