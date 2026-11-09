import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { collectAudit, collectIdentity, isPassthrough, parsePorcelainZ, run } from './cli.mjs';

const gitEnv = {
  ...process.env,
  GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.com',
  GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.com',
};
const CLI = new URL('./cli.mjs', import.meta.url).href;
const g = (cwd, ...args) => execFileSync('git', args, { cwd, env: gitEnv, stdio: ['ignore', 'pipe', 'pipe'] }).toString();

describe('git-sentinel', () => {
  let tmp;
  let repo;
  const origCwd = process.cwd();
  const origExit = process.exitCode;

  beforeEach(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-'));
    repo = path.join(tmp, 'repo');
    fs.mkdirSync(repo);
    g(repo, 'init', '-q', '-b', 'main');
    g(repo, 'config', 'commit.gpgsign', 'false');
  });
  it('flags a machine-derived email in config and in history', () => {
    g(repo, 'config', 'user.name', 'A Person');
    g(repo, 'config', 'user.email', 'someone@Their-Mac.local');
    fs.writeFileSync(path.join(repo, 'a'), '1');
    g(repo, 'add', 'a');
    execFileSync('git', ['commit', '-qm', 'one'], { cwd: repo, stdio: 'ignore', env: { ...process.env, GIT_AUTHOR_EMAIL: 'someone@Their-Mac.local', GIT_COMMITTER_EMAIL: 'someone@Their-Mac.local' } });
    const r = collectIdentity(repo);
    expect(r.ok).toBe(false);
    expect(r.machineCommits).toBe(1);
    expect(r.history[0]).toMatchObject({ email: 'someone@Their-Mac.local', commits: 1, machine: true });
    g(repo, 'config', 'user.email', 'someone@example.com');
    expect(collectIdentity(repo).ok).toBe(true);
    expect(collectIdentity(repo).machineCommits).toBe(1);
  });

  afterEach(() => {
    process.chdir(origCwd);
    process.exitCode = origExit;
    vi.restoreAllMocks();
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  const commit = (name = 'a.txt', body = 'x\n') => {
    fs.writeFileSync(path.join(repo, name), body);
    g(repo, 'add', '--', name);
    g(repo, 'commit', '-q', '-m', `add ${name}`);
  };

  it('push runs git push with the caller arguments and returns git exit status', async () => {
    commit();
    const remote = path.join(tmp, 'remote.git');
    g(tmp, 'init', '-q', '--bare', remote);
    g(repo, 'remote', 'add', 'origin', remote);
    process.chdir(repo);
    await run(['node', 'total-recall', 'git-sentinel', 'push', '-q', 'origin', 'main']);
    expect(process.exitCode ?? 0).toBe(0);
    expect(g(remote, 'rev-parse', 'main').trim()).toBe(g(repo, 'rev-parse', 'HEAD').trim());
    process.exitCode = undefined;
    await run(['node', 'total-recall', 'git-sentinel', 'push', '-q', 'nowhere', 'main']);
    expect(process.exitCode).not.toBe(0);
  });

  it('every git command dispatches to git with the same exit status as raw git', async () => {
    const cmds = execFileSync('git', ['--list-cmds=main,others,nohelpers'], { encoding: 'utf8' }).split('\n').filter(Boolean);
    expect(cmds.length).toBeGreaterThan(100);
    for (const cmd of ['status', 'log', 'branch', 'tag', 'stash', 'merge', 'rebase', 'pull', 'fetch', 'cherry-pick', 'reset', 'switch', 'remote', 'worktree']) {
      expect(cmds).toContain(cmd);
      expect(isPassthrough([cmd, '-h'])).toBe(true);
    }
    for (const cmd of ['audit', 'identity', 'worktree-list']) expect(isPassthrough([cmd])).toBe(false);
    expect(isPassthrough(['diff', '--json'])).toBe(false);
    expect(isPassthrough(['diff', 'HEAD~1'])).toBe(true);
    expect(isPassthrough(['commit', '-m', 'x', '--all'])).toBe(false);
    expect(isPassthrough(['commit', '--amend', '--no-edit'])).toBe(true);
    commit();
    process.chdir(repo);
    for (const cmd of cmds.filter(c => !['credential-cache--daemon', 'daemon', 'http-backend', 'upload-pack', 'receive-pack', 'upload-archive', 'shell', 'instaweb', 'gui', 'gitk', 'citool', 'difftool', 'mergetool', 'web--browse', 'p4', 'svn', 'cvsserver', 'cvsimport', 'cvsexportcommit', 'archimport', 'imap-send', 'send-email', 'request-pull', 'quiltimport'].includes(c))) {
      const raw = spawnSync('git', [cmd, '-h'], { cwd: repo, stdio: 'ignore', timeout: 10000 }).status;
      const out = spawnSync(process.execPath, ['--input-type=module', '-e', `import('${CLI}').then(m => m.run(['node','total-recall','git','${cmd}','-h'])).then(() => process.exit(process.exitCode ?? 0))`], { cwd: repo, stdio: 'ignore', timeout: 10000 }).status;
      expect([cmd, out]).toEqual([cmd, raw]);
    }
  }, 120000);

  it('passthrough preserves a failing git command exit status and runs git log', async () => {
    commit();
    process.chdir(repo);
    await run(['node', 'total-recall', 'git', 'log', '--oneline', '-1']);
    expect(process.exitCode ?? 0).toBe(0);
    await run(['node', 'total-recall', 'git', 'rev-parse', '--verify', 'no-such-ref']);
    expect(process.exitCode).toBe(128);
    process.exitCode = undefined;
  });

  it('counts a worktree-only modification as unstaged (leading space preserved)', () => {
    commit();
    fs.writeFileSync(path.join(repo, 'a.txt'), 'y\n');
    const { report } = collectAudit(repo);
    expect(report.stagedFiles).toBe(0);
    expect(report.unstagedFiles).toBe(1);
    expect(report.totalDirty).toBe(1);
    expect(report.isClean).toBe(false);
  });

  it('counts staged, both, deleted, renamed, untracked and spaced names', () => {
    commit('a.txt'); commit('b.txt'); commit('c.txt'); commit('d.txt'); commit('e.txt');
    fs.writeFileSync(path.join(repo, 'a.txt'), '1\n'); g(repo, 'add', 'a.txt'); // staged
    fs.writeFileSync(path.join(repo, 'b.txt'), '1\n'); g(repo, 'add', 'b.txt');
    fs.writeFileSync(path.join(repo, 'b.txt'), '2\n'); // both
    fs.rmSync(path.join(repo, 'c.txt')); // unstaged delete
    g(repo, 'mv', 'd.txt', 'd renamed.txt'); // staged rename
    fs.writeFileSync(path.join(repo, ' M odd name.txt'), 'u\n'); // untracked, name mimics columns
    const { report } = collectAudit(repo);
    expect(report.stagedFiles).toBe(3); // a, b, rename
    expect(report.unstagedFiles).toBe(2); // b, c
    expect(report.untrackedFiles).toBe(1);
    expect(report.totalDirty).toBe(5);
  });

  it('parses -z rename entries without double counting', () => {
    const c = parsePorcelainZ('R  new name\0old name\0?? x\0 M y\0');
    expect(c).toMatchObject({ staged: 1, unstaged: 1, untracked: 1, total: 3 });
  });

  it('does not claim sync for a clean repo with no upstream', () => {
    commit();
    const { report } = collectAudit(repo);
    expect(report.isClean).toBe(true);
    expect(report.upstreamStatus).toBe('none');
    expect(report.unpushedCommits).toBeNull();
    expect(report.behindCommits).toBeNull();
  });

  it('reports detached and unborn heads without sync claims', () => {
    let { report } = collectAudit(repo);
    expect(report.headState).toBe('unborn');
    expect(report.upstreamStatus).toBe('unborn');
    expect(report.unpushedCommits).toBeNull();
    commit();
    g(repo, 'checkout', '-q', '--detach');
    ({ report } = collectAudit(repo));
    expect(report.headState).toBe('detached');
    expect(report.branch).toBeNull();
    expect(report.unpushedCommits).toBeNull();
  });

  it('reports known ahead/behind against a real upstream', () => {
    commit();
    const remote = path.join(tmp, 'remote.git');
    g(tmp, 'init', '-q', '--bare', '-b', 'main', remote);
    g(repo, 'remote', 'add', 'origin', remote);
    g(repo, 'push', '-q', '-u', 'origin', 'main');
    let { report } = collectAudit(repo);
    expect(report).toMatchObject({ upstreamStatus: 'tracking', unpushedCommits: 0, behindCommits: 0, upstream: 'origin/main' });
    commit('b.txt');
    ({ report } = collectAudit(repo));
    expect(report).toMatchObject({ unpushedCommits: 1, behindCommits: 0 });
  });

  it('exits nonzero outside a repository, in JSON and text', async () => {
    const outside = path.join(tmp, 'plain');
    fs.mkdirSync(outside);
    process.chdir(outside);
    const out = vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await run(['node', 'tr', 'git-sentinel', 'audit', '--json']);
    expect(process.exitCode).toBe(1);
    expect(JSON.parse(out.mock.calls[0][0])).toMatchObject({ ok: false });
  });

  it('never reports clean when status fails', () => {
    commit();
    // Corrupt the index so `git status` fails while rev-parse still works.
    fs.writeFileSync(path.join(repo, '.git', 'index'), 'garbage');
    const res = collectAudit(repo);
    expect(res.ok).toBe(false);
    expect(res.report.isClean).toBeNull();
    expect(res.report.totalDirty).toBeNull();
    expect(res.errors).toContain('status');
  });

  it('audit --json is parseable; default/diff/help/unknown verbs behave', async () => {
    commit();
    fs.writeFileSync(path.join(repo, 'a.txt'), 'z\n');
    process.chdir(repo);
    const out = vi.spyOn(console, 'log').mockImplementation(() => {});
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});

    await run(['node', 'tr', 'git-sentinel', 'audit', '--json']);
    expect(JSON.parse(out.mock.calls[0][0])).toMatchObject({ branch: 'main', unstagedFiles: 1, stagedFiles: 0 });
    expect(process.exitCode).toBe(origExit);

    out.mockClear();
    await run(['node', 'tr', 'git-sentinel']);
    expect(out.mock.calls.flat().join('\n')).toContain('No upstream configured');
    expect(out.mock.calls.flat().join('\n')).not.toContain('Up to date');

    out.mockClear();
    await run(['node', 'tr', 'git-sentinel', 'diff', '--json']);
    expect(out.mock.calls.flat().join('\n')).toContain('a.txt');

    out.mockClear();
    await run(['node', 'tr', 'git-sentinel', '--help']);
    expect(out.mock.calls[0][0]).toContain('Usage');

    // Not a plugin operation, so git itself answers: an unknown git command exits 1.
    await run(['node', 'tr', 'git-sentinel', 'bogus']);
    expect(process.exitCode).toBe(1);
  });

  it('returns the actual staged, unstaged and base-relative patches and rejects invalid input', async () => {
    commit();
    fs.writeFileSync(path.join(repo, 'a.txt'), 'staged\n');
    g(repo, 'add', 'a.txt');
    fs.writeFileSync(path.join(repo, 'a.txt'), 'working\n');
    process.chdir(repo);
    const out = vi.spyOn(console, 'log').mockImplementation(() => {});
    const read = async (...args) => {
      process.exitCode = 0;
      await run(['node', 'tr', 'git-sentinel', 'diff', ...args, '--json']);
      return JSON.parse(out.mock.calls.at(-1)[0]);
    };
    expect((await read('--patch')).patch).toMatch(/-staged\n\+working/);
    expect((await read('--patch', '--cached')).patch).toMatch(/-x\n\+staged/);
    expect((await read('--patch', '--base', 'main')).patch).toMatch(/-x\n\+working/);
    expect((await read('--patch', '--base', 'missing')).ok).toBe(false);
    expect(process.exitCode).toBe(1);
    expect((await read('--misspelled')).ok).toBe(false);
    expect(process.exitCode).toBe(2);
  });

  it('creates and lists a registered linked worktree and refuses dirty or foreign removal', async () => {
    commit();
    const tree = path.join(tmp, 'agent worktree');
    process.chdir(repo);
    const out = vi.spyOn(console, 'log').mockImplementation(() => {});
    const invoke = async (...args) => {
      process.exitCode = 0;
      await run(['node', 'tr', 'git-sentinel', ...args, '--json']);
      return JSON.parse(out.mock.calls.at(-1)[0]);
    };
    const created = await invoke('worktree-create', tree, '--base', 'main');
    expect(created).toMatchObject({ ok: true, detached: true, path: fs.realpathSync(tree) });
    expect((await invoke('worktree-list')).worktrees).toEqual(expect.arrayContaining([expect.objectContaining({ path: created.path, detached: true })]));
    fs.writeFileSync(path.join(tree, 'a.txt'), 'keep changes\n');
    expect((await invoke('worktree-remove', tree)).ok).toBe(false);
    expect(fs.readFileSync(path.join(tree, 'a.txt'), 'utf8')).toBe('keep changes\n');
    expect((await invoke('worktree-remove', tmp, '--force')).ok).toBe(false);
    expect((await invoke('worktree-remove', repo, '--force')).ok).toBe(false);
    expect(await invoke('worktree-remove', tree, '--force')).toMatchObject({ ok: true, removed: true });
    expect(fs.existsSync(tree)).toBe(false);
  });

  describe('commit', () => {
    let out;
    const invoke = async (...args) => {
      process.exitCode = 0;
      await run(['node', 'tr', 'git-sentinel', 'commit', ...args, '--json']);
      return { ...JSON.parse(out.mock.calls.at(-1)[0]), exitCode: process.exitCode };
    };
    const head = () => g(repo, 'rev-parse', 'HEAD').trim();

    beforeEach(() => {
      g(repo, 'config', 'user.name', 'A Person');
      g(repo, 'config', 'user.email', 'someone@example.com');
      out = vi.spyOn(console, 'log').mockImplementation(() => {});
      process.chdir(repo);
    });

    it('commits every change with --all, including deletions and untracked files, and never pushes', async () => {
      commit('gone.txt');
      commit('kept.txt');
      fs.rmSync(path.join(repo, 'gone.txt'));
      fs.writeFileSync(path.join(repo, 'kept.txt'), 'changed\n');
      fs.writeFileSync(path.join(repo, 'new file.txt'), 'new\n');
      const r = await invoke('--all', '--message', 'Tidy files\n\nBody line.');
      expect(r).toMatchObject({ ok: true, subject: 'Tidy files', author: 'A Person <someone@example.com>', branch: 'main', pushed: false, exitCode: 0 });
      expect(r.files.sort()).toEqual(['gone.txt', 'kept.txt', 'new file.txt']);
      expect(r.commit).toBe(head());
      expect(g(repo, 'log', '-1', '--format=%B').trim()).toBe('Tidy files\n\nBody line.');
      expect(g(repo, 'status', '--porcelain')).toBe('');
    });

    it('commits only the named paths and leaves the rest of the tree alone', async () => {
      commit();
      fs.writeFileSync(path.join(repo, 'a.txt'), 'y\n');
      fs.writeFileSync(path.join(repo, 'b.txt'), 'b\n');
      const r = await invoke('-m', 'Only b', 'b.txt');
      expect(r).toMatchObject({ ok: true, files: ['b.txt'] });
      expect(g(repo, 'status', '--porcelain')).toBe(' M a.txt\n');
    });

    it('refuses a machine-derived email, an empty commit, conflicts, a missing message and --all with paths', async () => {
      commit();
      const before = head();
      fs.writeFileSync(path.join(repo, 'a.txt'), 'y\n');

      expect(await invoke('--all')).toMatchObject({ ok: false, exitCode: 1, error: expect.stringContaining('--message') });
      expect(await invoke('--all', '-m', 'x', 'a.txt')).toMatchObject({ ok: false, error: 'Use --all or name paths, not both' });
      expect(await invoke('-m', 'nothing staged')).toMatchObject({ ok: false, error: expect.stringContaining('Nothing is staged') });

      g(repo, 'config', 'user.email', 'someone@Their-Mac.local');
      expect(await invoke('--all', '-m', 'x')).toMatchObject({ ok: false, exitCode: 1, error: expect.stringContaining('names a machine') });
      g(repo, 'config', 'user.email', 'someone@example.com');
      expect(head()).toBe(before);
      expect(g(repo, 'diff', '--cached', '--name-only')).toBe('');

      g(repo, 'checkout', '-q', '.');
      g(repo, 'checkout', '-q', '-b', 'side');
      commit('a.txt', 'side\n');
      g(repo, 'checkout', '-q', 'main');
      commit('a.txt', 'main\n');
      try { g(repo, 'merge', '-q', 'side'); } catch { /* conflict expected */ }
      expect(await invoke('--all', '-m', 'x')).toMatchObject({ ok: false, error: expect.stringContaining('unresolved conflict') });
    });

    it('surfaces a failing commit hook instead of bypassing it', async () => {
      commit();
      fs.writeFileSync(path.join(repo, '.git', 'hooks', 'pre-commit'), '#!/bin/sh\necho hook said no >&2\nexit 1\n', { mode: 0o755 });
      fs.writeFileSync(path.join(repo, 'a.txt'), 'y\n');
      expect(await invoke('--all', '-m', 'x')).toMatchObject({ ok: false, error: 'hook said no' });
    });
  });
});
