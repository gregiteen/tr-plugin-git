import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readStartupCheckOutput } from 'total-recall-brain/src/core/plugin-contracts/startup-check.mjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fixture } from '../../test/phase2-fixtures.mjs';
import { defaultBranch, inspectUnmerged, operations, summarize } from './unmerged.mjs';

const require = createRequire(import.meta.url);
const runner = require.resolve('total-recall-brain/src/core/plugin-runner-child.mjs');
const manifestUrl = new URL('../../plugin.json', import.meta.url);
const manifest = JSON.parse(readFileSync(manifestUrl, 'utf8'));
const handler = fileURLToPath(new URL(manifest.cli.handler, manifestUrl));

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
  const startup = (cwd, env = {}) => {
    const { command, args, timeout_ms: timeout } = manifest.startup_check;
    const child = spawnSync(process.execPath, [runner, handler, manifest.cli.command, command, ...args], {
      cwd, env: { ...f.env, TR_PLUGIN_COMMAND_MODE: 'cli', ...env }, encoding: 'utf8', timeout,
    });
    expect(child.error).toBeUndefined();
    return child;
  };
  const expectStartupFailure = (child, diagnostic) => {
    expect(child.status).toBe(1);
    expect(JSON.parse(child.stdout)).toMatchObject({ ok: false, outstanding: 0, error: expect.stringMatching(diagnostic) });
    expect(readStartupCheckOutput(child.stdout)).toMatchObject({
      status: 'unavailable', outstanding: 0, summary: expect.stringMatching(diagnostic), reason: 'the check reported a failure',
    });
  };

  it('returns neutral startup output in a plain directory', () => {
    const plain = mkdtempSync(path.join(os.tmpdir(), 'git-startup-plain-'));
    try {
      const child = startup(plain);
      expect(child.status).toBe(0);
      expect(child.stderr).toBe('');
      expect(JSON.parse(child.stdout)).toMatchObject({
        ok: true, outstanding: 0, summary: expect.stringMatching(/skipped.*outside a Git worktree/i), repositories: [],
      });
      expect(readStartupCheckOutput(child.stdout)).toMatchObject({ status: 'ok', outstanding: 0 });
    } finally { rmSync(plain, { recursive: true, force: true }); }
  });

  it('reports unmerged work through the startup CLI from a repository subdirectory', () => {
    branchWithCommit('startup-feature');
    const cwd = path.join(f.cwd, 'subdirectory');
    mkdirSync(cwd);
    const child = startup(cwd);
    expect(child.status).toBe(0);
    expect(readStartupCheckOutput(child.stdout)).toMatchObject({
      status: 'attention', outstanding: 1, summary: expect.stringContaining('branch startup-feature'),
    });
    expect(JSON.parse(child.stdout).repositories[0]).toMatchObject({ path: f.cwd, defaultBranch: 'main' });
  });

  it('preserves a real Git diagnostic for a broken gitfile', () => {
    const cwd = path.join(f.cwd, 'broken-worktree');
    mkdirSync(cwd);
    writeFileSync(path.join(cwd, '.git'), 'gitdir: missing-git-dir\n');
    expectStartupFailure(startup(cwd), /not a git repository|gitfile.*valid repository/i);
  });

  it('rejects a corrupt .git directory that Git discovery can skip', () => {
    const cwd = path.join(f.cwd, 'subdirectory');
    mkdirSync(cwd);
    f.write('.git/HEAD', 'corrupt HEAD\n');
    expectStartupFailure(startup(cwd), /metadata.*\.git/i);
  });

  it.skipIf(process.getuid?.() === 0)('rejects inaccessible Git metadata', () => {
    const gitDir = path.join(f.cwd, '.git');
    chmodSync(gitDir, 0o000);
    try { expectStartupFailure(startup(f.cwd), /metadata.*\.git|permission denied/i); }
    finally { chmodSync(gitDir, 0o700); }
  });

  it('treats an invalid explicit GIT_DIR as a startup error', () => {
    expectStartupFailure(startup(f.cwd, { GIT_DIR: 'missing-git-dir' }), /missing-git-dir/);
  });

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

  it('shows the first repository and its counts when its description exceeds the summary budget', () => {
    const branches = Array.from({ length: 10 }, (_, i) => ({ branch: `long-${i}-${'branch'.repeat(15)}`, commits: 1, pushed: false }));
    const repo = { path: '/repos/large-plugin', outstanding: 10, branches, worktrees: [] };
    const text = summarize([repo], '/home/none');
    expect(text.length).toBeLessThanOrEqual(480);
    expect(text).toContain('/repos/large-plugin: 10 branches');
    expect(text).not.toContain('more repositor');
    expect(text.endsWith('Details: total-recall git unmerged.')).toBe(true);
  });

  it('rejects unknown options', async () => {
    expect(await operations.unmerged.run(['--everything'], f.ctx)).toBe(1);
  });
});
