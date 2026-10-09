import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { collectAudit, parsePorcelainZ, run } from './cli.mjs';

const gitEnv = {
  ...process.env,
  GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.com',
  GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.com',
};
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
    await run(['node', 'tr', 'git-sentinel', 'diff']);
    expect(out.mock.calls.flat().join('\n')).toContain('a.txt');

    out.mockClear();
    await run(['node', 'tr', 'git-sentinel', 'help']);
    expect(out.mock.calls[0][0]).toContain('Usage');

    await run(['node', 'tr', 'git-sentinel', 'bogus']);
    expect(process.exitCode).toBe(2);
    expect(err).toHaveBeenCalled();
  });
});
