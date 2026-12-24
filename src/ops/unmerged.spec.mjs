import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fixture } from '../../test/phase2-fixtures.mjs';
import { defaultBranch, inspectUnmerged, operations, summarize } from './unmerged.mjs';

describe('unmerged', () => {
  let f;
  beforeEach(() => {
    f = fixture(); f.commit();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => { f.cleanup(); vi.restoreAllMocks(); });
  const result = () => JSON.parse(console.log.mock.calls.at(-1)[0]);
  const branchWithCommit = (name, file = name.replace(/\W/g, '-'), body = 'work\n') => {
    f.g('checkout', '-qb', name); const tip = f.commit(file, body); f.g('checkout', '-q', 'main'); return tip;
  };

  it('reports nothing for a repository whose work is all on the default branch', async () => {
    f.write('in-progress-on-main', 'edit');
    expect(await operations.unmerged.run([], f.ctx)).toBe(0);
    expect(result()).toMatchObject({ ok: true, outstanding: 0, summary: 'No branch or worktree holds work outside the default branch in this repository.' });
  });

  it('lists a branch whose commits are not in main, and not one that landed', () => {
    branchWithCommit('codex/plugin-workspaces');
    branchWithCommit('merged'); f.g('merge', '-q', '--ff-only', 'merged');
    const picked = branchWithCommit('picked', 'picked-file');
    f.g('cherry-pick', picked);
    const report = inspectUnmerged(f.cwd, f.ctx);
    expect(report.defaultBranch).toBe('main');
    expect(report.branches).toEqual([expect.objectContaining({ branch: 'codex/plugin-workspaces', commits: 1, pushed: false, upstream: null, worktree: null, subject: 'Fixture commit' })]);
    expect(report.outstanding).toBe(1);
  });

  it('counts uncommitted changes in a linked worktree and commits only a detached worktree holds', () => {
    const named = path.join(f.cwd, 'wt-named');
    f.g('worktree', 'add', '-qb', 'feature', named);
    writeFileSync(path.join(named, 'draft.txt'), 'unsaved');
    writeFileSync(path.join(named, 'file'), 'changed');
    const detached = path.join(f.cwd, 'wt-detached');
    f.g('worktree', 'add', '-q', '--detach', detached);
    f.g('-C', detached, 'commit', '-q', '--allow-empty', '-m', 'only here');
    const report = inspectUnmerged(f.cwd, f.ctx);
    expect(report.worktrees).toHaveLength(2);
    expect(report.worktrees).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: named, branch: 'feature', detached: false, uncommitted: 2, orphanCommits: 0 }),
      expect.objectContaining({ path: detached, branch: null, detached: true, uncommitted: 0, orphanCommits: 1 }),
    ]));
    expect(report.outstanding).toBe(2);
  });

  it('shows a stale worktree record and a kept branch without counting them', () => {
    const gone = path.join(f.cwd, 'wt-gone');
    f.g('worktree', 'add', '-q', '--detach', gone);
    rmSync(gone, { recursive: true, force: true });
    branchWithCommit('production');
    f.g('config', '--add', 'totalrecall.keepBranch', 'production');
    const report = inspectUnmerged(f.cwd, f.ctx);
    expect(report.prunable).toEqual([expect.objectContaining({ path: gone })]);
    expect(report.kept).toEqual([expect.objectContaining({ branch: 'production', commits: 1 })]);
    expect(report.outstanding).toBe(0);
  });

  it('finds the default branch from origin when it is not main', () => {
    f.g('branch', '-m', 'main', 'trunk');
    f.g('init', '-q', '--bare', 'remote.git'); f.g('remote', 'add', 'origin', './remote.git');
    f.g('push', '-qu', 'origin', 'trunk');
    f.g('symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/trunk');
    const local = { ...f.ctx, git: (a, o) => f.ctx.git(['-C', f.cwd, ...a], o) };
    expect(defaultBranch(local)).toEqual({ name: 'trunk', refs: ['refs/heads/trunk', 'refs/remotes/origin/trunk'] });
    f.g('checkout', '-qb', 'side'); f.commit('side-file', 'side\n'); f.g('checkout', '-q', 'trunk');
    f.g('push', '-q', 'origin', 'side');
    expect(inspectUnmerged(f.cwd, f.ctx).branches).toEqual([expect.objectContaining({ branch: 'side', pushed: true })]);
  });

  it('covers every registered repository and fails when one cannot be read', async () => {
    branchWithCommit('left-behind');
    const plainFolder = mkdtempSync(path.join(os.tmpdir(), 'git-plain-brain-'));
    f.env.GIT_PLUGIN_TEST_REPOS = JSON.stringify([f.cwd, path.join(f.cwd, 'missing'), plainFolder]);
    expect(await operations.unmerged.run(['--registered'], f.ctx)).toBe(1);
    const body = result();
    expect(body.ok).toBe(false);
    expect(body.outstanding).toBe(1);
    expect(body.repositories[1]).toMatchObject({ error: 'Registered path does not exist' });
    expect(body.repositories[2]).toMatchObject({ notRepository: true, outstanding: 0 });
    expect(body.repositories[2].error).toBeUndefined();
    rmSync(plainFolder, { recursive: true, force: true });
    expect(body.summary).toMatch(/^1 branch or worktree hold work not in the default branch: .*branch left-behind \(\+1, not pushed\).*1 repository could not be read/);
  });

  it('keeps the summary to one bounded line', () => {
    const repos = Array.from({ length: 40 }, (_, i) => ({ path: `/repos/plugin-${i}`, outstanding: 1, branches: [{ branch: `codex/home-${i}`, commits: 3, pushed: false }], worktrees: [], kept: [], prunable: [] }));
    const text = summarize(repos, '/home/none');
    expect(text.length).toBeLessThan(600);
    expect(text).toMatch(/and \d+ more repositories/);
    expect(text.endsWith('Details: total-recall git unmerged --registered.')).toBe(true);
  });

  it('reports ok with zero outstanding when invoked outside a git repository', async () => {
    const plainFolder = mkdtempSync(path.join(os.tmpdir(), 'git-non-repo-'));
    try {
      const nonRepoCtx = { ...f.ctx, cwd: plainFolder, git: (a, o) => f.ctx.git(['-C', plainFolder, ...a], o) };
      expect(await operations.unmerged.run([], nonRepoCtx)).toBe(0);
      expect(result()).toMatchObject({
        ok: true,
        outstanding: 0,
        summary: 'Not a git repository; unmerged branch checks apply to repositories.',
        repositories: [],
      });
    } finally {
      rmSync(plainFolder, { recursive: true, force: true });
    }
  });

  it('reports ok with unborn:true on an initialized repository with zero commits while still failing closed when commits exist without a default branch', async () => {
    const unbornDir = mkdtempSync(path.join(os.tmpdir(), 'git-unborn-repo-'));
    try {
      f.ctx.git(['-C', unbornDir, 'init', '-q', '-b', 'main']);
      const report = inspectUnmerged(unbornDir, f.ctx);
      expect(report).toMatchObject({ defaultBranch: 'main', unborn: true, outstanding: 0 });
      expect(report.error).toBeUndefined();

      f.ctx.git(['-C', unbornDir, 'checkout', '-qb', 'orphan-custom']);
      f.ctx.git(['-C', unbornDir, 'config', 'user.name', 'Fixture']);
      f.ctx.git(['-C', unbornDir, 'config', 'user.email', 'fixture@example.com']);
      f.ctx.git(['-C', unbornDir, 'config', 'init.defaultBranch', 'nonexistent-default']);
      writeFileSync(path.join(unbornDir, 'a.txt'), 'hello\n');
      f.ctx.git(['-C', unbornDir, 'add', 'a.txt']);
      f.ctx.git(['-C', unbornDir, 'commit', '-qm', 'Initial on custom branch']);
      const broken = inspectUnmerged(unbornDir, f.ctx);
      expect(broken.error).toContain('No default branch');
    } finally {
      rmSync(unbornDir, { recursive: true, force: true });
    }
  });

  it('rejects unknown options', async () => {
    expect(await operations.unmerged.run(['--everything'], f.ctx)).toBe(1);
  });
});
