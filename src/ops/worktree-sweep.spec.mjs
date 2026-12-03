import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fixture } from '../../test/phase2-fixtures.mjs';
import { HOUR_MS } from './_worktree-inspection.mjs';
import { operations, staleWorktrees, sweepWorktrees } from './worktree-sweep.mjs';

describe('linked worktree cleanup on real repositories', () => {
  let f;
  let now;
  beforeEach(() => {
    f = fixture();
    f.env.TR_GLOBAL_BRAIN_DIR = path.join(f.cwd, 'test-brain');
    f.env.GIT_PLUGIN_TEST_REPOS = JSON.stringify([f.cwd]);
    f.g('init', '-q', '--bare', '-b', 'main', 'remote.git');
    f.g('remote', 'add', 'origin', './remote.git');
    f.commit('.gitignore', 'ignored\n');
    f.g('push', '-qu', 'origin', 'main');
    now = Date.now() + 8 * HOUR_MS;
  });
  afterEach(() => { f.cleanup(); vi.restoreAllMocks(); });

  function add(name, branch = name) {
    const dir = path.join(f.cwd, name);
    f.g('worktree', 'add', '-q', ...(branch ? ['-b', branch] : ['--detach']), dir);
    return dir;
  }
  function commitIn(dir, file = 'feature.txt') {
    writeFileSync(path.join(dir, file), 'feature');
    f.g('-C', dir, 'add', file);
    f.g('-C', dir, 'commit', '-qm', 'Feature work');
    return f.g('-C', dir, 'rev-parse', 'HEAD').trim();
  }
  const sweep = (settings = {}) => sweepWorktrees(f.ctx, { now, ...settings });
  const byPath = report => Object.fromEntries(report.repositories[0].worktrees.map(row => [row.path, row]));

  it('previews and removes a clean idle landed branch and detached worktree, retaining the branch and main', () => {
    const branch = add('feature');
    const detached = add('detached', null);
    f.env.GIT_PLUGIN_TEST_REPOS = JSON.stringify([branch, f.cwd]);
    const preview = sweep();
    expect(preview.repositories).toHaveLength(1);
    expect(preview.repositories[0].worktrees.map(row => row.action)).toEqual(['would-remove', 'would-remove']);
    expect(existsSync(branch) && existsSync(detached)).toBe(true);
    const report = sweep({ apply: true });
    expect(report.ok).toBe(true);
    expect(report.repositories[0].worktrees.map(row => row.action)).toEqual(['removed', 'removed']);
    expect(existsSync(branch) || existsSync(detached)).toBe(false);
    expect(f.g('show-ref', '--verify', 'refs/heads/feature')).toContain('refs/heads/feature');
    expect(f.g('worktree', 'list', '--porcelain')).toContain(`worktree ${f.cwd}\n`);
    expect(f.g('for-each-ref', 'refs/total-recall/worktree-sweep')).toBe('');
  });

  it('keeps unmerged work, even if it has reached local main and a synthetic remote tracking ref', () => {
    const dir = add('unmerged');
    const oid = commitIn(dir);
    f.g('merge', '--ff-only', 'unmerged');
    f.g('update-ref', 'refs/remotes/origin/main', oid);
    const row = byPath(sweep({ apply: true }))[dir];
    expect(row).toMatchObject({ action: 'kept', unmergedCommits: 1, commits: [{ oid, subject: 'Feature work' }] });
    expect(row.reasons).toContain('1 commit(s) outside the default branch');
    expect(existsSync(dir)).toBe(true);
    expect(f.g('rev-parse', 'refs/remotes/origin/main').trim()).toBe(oid);
  });

  it('uses the origin-advertised default when origin/HEAD and the local default are stale', () => {
    const dir = add('switch-origin');
    commitIn(dir);
    f.g('symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/main');
    f.g('push', '-q', 'origin', 'switch-origin:trunk');
    f.g('--git-dir=remote.git', 'symbolic-ref', 'HEAD', 'refs/heads/trunk');
    const report = sweep({ apply: true });
    expect(report.repositories[0].defaultBranch).toBe('trunk');
    expect(byPath(report)[dir].action).toBe('removed');
  });

  it('sweeps linked checkouts of a registered bare repository and preserves the bare primary', () => {
    const bare = path.join(f.cwd, 'remote.git');
    const linked = path.join(f.cwd, 'bare-linked');
    f.g('-C', bare, 'remote', 'add', 'origin', f.cwd);
    f.g('-C', bare, 'worktree', 'add', '-qb', 'bare-feature', linked);
    f.env.GIT_PLUGIN_TEST_REPOS = JSON.stringify([bare]);
    const report = sweep({ apply: true });
    expect(report.ok, JSON.stringify(report)).toBe(true);
    expect(byPath(report)[linked].action).toBe('removed');
    expect(f.g('-C', bare, 'rev-parse', '--is-bare-repository').trim()).toBe('true');
  });

  it('keeps tracked edits, untracked files hidden by config, and ignored files', () => {
    const dirty = add('dirty');
    writeFileSync(path.join(dirty, '.gitignore'), 'changed');
    writeFileSync(path.join(dirty, 'draft'), 'new');
    const ignored = add('with-ignored');
    writeFileSync(path.join(ignored, 'ignored'), 'private');
    f.g('config', 'status.showUntrackedFiles', 'no');
    const rows = byPath(sweep({ apply: true }));
    expect(rows[dirty]).toMatchObject({ action: 'kept', uncommitted: 2, untracked: 1 });
    expect(rows[dirty].changes).toEqual([{ status: ' M', path: '.gitignore' }, { status: '??', path: 'draft' }]);
    expect(rows[ignored]).toMatchObject({ action: 'kept', uncommitted: 0, ignored: 1 });
    expect(readFileSync(path.join(ignored, 'ignored'), 'utf8')).toBe('private');
  });

  it('keeps a checkout with a hidden dirty index entry', () => {
    const dir = add('index-hidden');
    f.g('-C', dir, 'update-index', '--assume-unchanged', '.gitignore');
    writeFileSync(path.join(dir, '.gitignore'), 'hidden edits');
    expect(byPath(sweep({ apply: true }))[dir]).toMatchObject({ action: 'kept', reasons: ['index has hidden or sparse paths'] });
  });

  it('keeps a worktree that a real process uses as its cwd or in its command line', async () => {
    const cwd = add('worktree with spaces', 'working-directory');
    const arg = add('command-argument');
    const child = spawn(process.execPath, ['-e', 'process.stdout.write("ready");setInterval(() => {}, 1000)', arg], { cwd });
    try {
      await once(child.stdout, 'data');
      const rows = byPath(sweep({ apply: true }));
      for (const dir of [cwd, arg]) {
        expect(rows[dir]).toMatchObject({ action: 'kept', inUse: true, reasons: ['running process uses the worktree'] });
      }
    } finally {
      child.kill();
      await once(child, 'exit');
    }
  });

  it('keeps recent checked-out files and a recently made commit by independent checks', () => {
    const file = add('recent-file');
    const commit = add('recent-commit');
    f.env.GIT_COMMITTER_DATE = new Date(now).toISOString();
    commitIn(commit);
    f.g('push', '-q', 'origin', 'recent-commit:main');
    delete f.env.GIT_COMMITTER_DATE;
    expect(byPath(sweep({ apply: true, now: Date.now() }))[file].reasons).toContain('last file change is too recent');
    const rows = byPath(sweep({ apply: true }));
    expect(rows[file].action).toBe('removed');
    expect(rows[commit]).toMatchObject({ action: 'kept', reasons: ['last commit is too recent'] });
  });

  it('prunes a missing folder selectively, leaving a locked missing record and preserving the branch', () => {
    const missing = add('missing');
    const locked = add('locked');
    f.g('worktree', 'lock', '--reason', 'external volume', locked);
    rmSync(missing, { recursive: true, force: true });
    rmSync(locked, { recursive: true, force: true });
    const rows = byPath(sweep({ apply: true }));
    expect(rows[missing]).toMatchObject({ action: 'pruned', exists: false });
    expect(rows[locked]).toMatchObject({ action: 'kept', exists: false, reasons: ['worktree is locked'] });
    expect(f.g('show-ref', '--verify', 'refs/heads/missing')).toContain('refs/heads/missing');
    const after = f.g('worktree', 'list', '--porcelain');
    expect(after).not.toContain(missing);
    expect(after).toContain(locked);
  });

  it('keeps a live or missing detached registration holding unique history', () => {
    const dir = add('detached-unique', null);
    const oid = commitIn(dir);
    const active = byPath(sweep({ apply: true }))[dir];
    expect(active).toMatchObject({ action: 'kept', branch: null, commits: [{ oid, subject: 'Feature work' }] });
    rmSync(dir, { recursive: true, force: true });
    const missing = byPath(sweep({ apply: true }))[dir];
    expect(missing).toMatchObject({ action: 'kept', exists: false, commits: [{ oid, subject: 'Feature work' }] });
  });

  it('keeps named, previous-branch and detached stash origins', () => {
    const named = add('named-stash');
    const detached = add('detached-stash', null);
    for (const dir of [named, detached]) {
      writeFileSync(path.join(dir, '.gitignore'), 'local');
      f.g('-C', dir, 'stash', 'push', '-qm', 'saved changes');
    }
    f.g('-C', named, 'switch', '-qc', 'renamed-checkout-branch');
    const rows = byPath(sweep({ apply: true }));
    for (const dir of [named, detached]) {
      expect(rows[dir]).toMatchObject({ action: 'kept', uncommitted: 0 });
      expect(rows[dir].reasons).toContain('stash may belong to this worktree');
    }
  });

  it('removes nothing if fetch fails even when origin advertises its HEAD and local refs exist', () => {
    const dir = add('fetch-failed');
    const missing = add('fetch-failed-missing');
    rmSync(missing, { recursive: true, force: true });
    const ctx = { ...f.ctx, git(args, options) {
      if (args[2] === 'fetch') {
        // The real remote advertises its ref but does not have an upload-pack
        // program at this path. The actual fetch exits with a failure.
        return f.ctx.git([...args.slice(0, 3), '--upload-pack=/no-such-fixture-upload-pack', ...args.slice(3)], options);
      }
      return f.ctx.git(args, options);
    } };
    const report = sweepWorktrees(ctx, { apply: true, now });
    expect(report.ok).toBe(false);
    for (const row of Object.values(byPath(report))) {
      expect(row).toMatchObject({ action: 'kept', reasons: ['could not fetch and verify the default branch on origin'] });
    }
    expect(existsSync(dir)).toBe(true);
    expect(f.g('worktree', 'list', '--porcelain')).toContain(missing);
  });

  it('keeps valid results with malformed registry rows and saves the apply report', async () => {
    const dir = add('clean');
    f.env.GIT_PLUGIN_TEST_BRAIN_LIST = JSON.stringify([{ path: 'relative' }, { path: f.cwd }]);
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    expect(await operations['worktree-sweep'].run(['--apply', '--min-idle-hours', '0'], f.ctx)).toBe(1);
    const report = JSON.parse(log.mock.calls.at(-1)[0]);
    expect(report.errors).toEqual([expect.objectContaining({ row: 1 })]);
    expect(byPath(report)[dir].action).toBe('removed');
    expect(JSON.parse(readFileSync(report.reportPath, 'utf8')).repositories).toEqual(report.repositories);
  });

  it('alerts only for existing kept dirty or unmerged worktrees older than seven days', () => {
    const old = add('old');
    const clean = add('old-clean');
    const missing = add('old-missing');
    f.g('worktree', 'lock', clean);
    f.g('worktree', 'lock', missing);
    rmSync(missing, { recursive: true, force: true });
    writeFileSync(path.join(old, 'draft'), 'unfinished');
    const recent = sweep();
    expect(staleWorktrees(recent, now)).toEqual([]);
    const future = now + 7 * 24 * HOUR_MS;
    expect(staleWorktrees(sweep({ now: future }), future).map(row => row.path)).toEqual([old]);
  });

  function mergeThroughPlugin(...args) {
    const module = new URL('../../cli.mjs', import.meta.url).href;
    return spawnSync(process.execPath, ['--input-type=module', '-e',
      `await (await import(${JSON.stringify(module)})).run(['node', 'total-recall', 'git', ...process.argv.slice(1)])`,
      '--', ...args], { cwd: f.cwd, env: f.env, encoding: 'utf8' });
  }

  it('removes a clean branch worktree when the real plugin merge lands it, retaining its branch', () => {
    const dir = add('landed-branch');
    const oid = commitIn(dir);
    const result = mergeThroughPlugin('-C', f.cwd, 'merge', '--ff-only', 'landed-branch');
    expect(result.status, result.stderr).toBe(0);
    expect(result.stderr).toContain(`Removed landed worktree ${dir}`);
    expect(existsSync(dir)).toBe(false);
    expect(f.g('rev-parse', 'main', 'landed-branch')).toBe(`${oid}\n${oid}\n`);
  });

  it('keeps a dirty branch worktree after merge and does not clean up on a non-default branch', () => {
    const dir = add('dirty-branch');
    commitIn(dir);
    f.g('switch', '-qc', 'integration');
    expect(mergeThroughPlugin('merge', '--ff-only', 'dirty-branch').status).toBe(0);
    expect(existsSync(dir)).toBe(true);
    f.g('switch', 'main');
    writeFileSync(path.join(dir, 'draft'), 'unfinished');
    const result = mergeThroughPlugin('merge', '--ff-only', 'dirty-branch');
    expect(result.status, result.stderr).toBe(0);
    expect(result.stderr).toContain(`Kept worktree ${dir}: 1 uncommitted file(s)`);
    expect(readFileSync(path.join(dir, 'draft'), 'utf8')).toBe('unfinished');
  });

  it('cleans on commit when Git finishes a previously started merge', () => {
    const dir = add('finish-merge');
    commitIn(dir);
    f.commit('main-side', 'independent content');
    expect(mergeThroughPlugin('merge', '--no-commit', 'finish-merge').status).toBe(0);
    expect(existsSync(dir)).toBe(true);
    const result = mergeThroughPlugin('commit', '-m', 'Finish fixture merge');
    expect(result.status, result.stderr).toBe(0);
    expect(result.stderr).toContain(`Removed landed worktree ${dir}`);
    expect(existsSync(dir)).toBe(false);
  });
});
