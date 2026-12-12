import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fixture } from '../../test/phase2-fixtures.mjs';
import { HOUR_MS } from './_worktree-inspection.mjs';
import { operations, originFingerprint, staleWorktrees, sweepWorktrees } from './worktree-sweep.mjs';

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
  function writeIn(root, file, contents = 'fixture content') {
    const target = path.join(root, file);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, contents);
  }
  function ignore(...patterns) {
    f.commit('.gitignore', patterns.join('\n') + '\n');
    f.g('push', '-q', 'origin', 'main');
  }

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

  it('reports independent clones of the same origin but does not delete them', () => {
    const clone = path.join(f.cwd, 'independent-clone');
    f.g('clone', '-q', path.join(f.cwd, 'remote.git'), clone);
    f.env.GIT_PLUGIN_TEST_REPOS = JSON.stringify([f.cwd, clone]);
    const report = sweep({ apply: true });
    expect(report.duplicateCheckouts).toEqual([{
      originFingerprint: expect.stringMatching(/^[a-f0-9]{64}$/),
      paths: [f.cwd, clone].sort(), action: 'review-only',
    }]);
    expect(existsSync(clone)).toBe(true);
    f.env.GIT_PLUGIN_TEST_REPOS = JSON.stringify([f.cwd]);
    f.env.GIT_CONFIG_GLOBAL = path.join(f.cwd, 'test-gitconfig');
    f.g('config','--global','--add','totalrecall.checkoutScanRoot',f.cwd);
    expect(sweep({apply:true}).duplicateCheckouts).toEqual(report.duplicateCheckouts);
    expect(existsSync(clone)).toBe(true);
    expect(originFingerprint('https://token@github.com/Example/Repo.git', f.cwd))
      .toBe(originFingerprint('git@github.com:example/repo.git', f.cwd));
    expect(originFingerprint('ssh://git@example.com:2222/a/b', f.cwd))
      .not.toBe(originFingerprint('git@example.com:a/b', f.cwd));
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
    expect(rows[ignored]).toMatchObject({ action: 'kept', uncommitted: 0, ignored: 1,
      protectedIgnoredPaths: ['ignored'], reasons: ['1 protected ignored path(s): "ignored"'] });
    expect(readFileSync(path.join(ignored, 'ignored'), 'utf8')).toBe('private');
  });

  it('removes ignored build and cache directories at any depth and root-relative derived reports and indexes', () => {
    const generated = ['node_modules', 'dist', 'build', 'out', 'coverage', '.next', '.turbo', '.vite',
      '.cache', '.vitest-tmp', '__pycache__', '.pytest_cache', '.venv'];
    ignore(...generated.map(name => name + '/'), '.DS_Store', '/.agent/');
    const dir = add('rebuildable');
    for (const name of generated) writeIn(dir, 'pkg/nested/' + name + '/output');
    writeIn(dir, 'pkg/.DS_Store');
    writeIn(dir, '.agent/memory-derived/index.json');
    writeIn(dir, '.agent/skills/total-recall/memory-derived/index.json');
    writeIn(dir, '.agent/skills/code-quality/reports/latest.json');
    const rows = byPath(sweep({ apply: true }));
    expect(rows[dir]).toMatchObject({ action: 'removed', protectedIgnoredCount: 0 });
    expect(existsSync(dir)).toBe(false);
  });

  it('names protected paths in collapsed ignored directories and retains private vault and project data', () => {
    ignore('/scratch/', '/docs/projects/', '/.claude/', '/vault/.events/', '/vault/runtime/', 'dist');
    const dir = add('private-work');
    const files = ['.claude/hooks/start', 'docs/projects/plan.md', 'pkg/dist',
      'scratch/only-copy.md', 'vault/.events/events.jsonl', 'vault/runtime/config/rate-card.md'];
    for (const file of files) writeIn(dir, file);
    const row = byPath(sweep({ apply: true }))[dir];
    expect(row).toMatchObject({ action: 'kept', uncommitted: 0, protectedIgnoredCount: 6,
      protectedIgnoredPaths: files.slice(0, 5) });
    expect(row.reasons).toEqual([`6 protected ignored path(s): ${files.slice(0, 5).map(file => JSON.stringify(file)).join(', ')}, …`]);
    for (const file of files) expect(existsSync(path.join(dir, file))).toBe(true);
  });

  it('adds multiple repository and global disposable globs without making sibling paths disposable', () => {
    ignore('/cache-root/');
    f.env.GIT_CONFIG_GLOBAL = path.join(f.cwd, 'fixture-global-config');
    f.g('config', '--global', '--add', 'totalrecall.sweepDisposable', 'cache-root/**/*.generated');
    f.g('config', '--local', '--add', 'totalrecall.sweepDisposable', 'cache-root/reports-*/');
    f.g('config', '--local', '--add', 'totalrecall.sweepDisposable', 'cache-root/exact.json');
    const disposable = add('config-matches');
    const retained = add('config-sibling');
    for (const file of ['cache-root/sub/app.generated', 'cache-root/reports-json/result', 'cache-root/exact.json']) {
      writeIn(disposable, file);
    }
    writeIn(retained, 'cache-root/sub/app.manual');
    writeIn(retained, 'cache-root/reports-file');
    const rows = byPath(sweep({ apply: true }));
    expect(rows[disposable]).toMatchObject({ action: 'removed', protectedIgnoredCount: 0 });
    expect(rows[retained]).toMatchObject({ action: 'kept',
      protectedIgnoredPaths: ['cache-root/reports-file', 'cache-root/sub/app.manual'] });
    expect(existsSync(disposable)).toBe(false);
  });

  it('removes a byte-identical ignored file but protects same-size differences and symlink references', () => {
    ignore('/scratch/');
    const identical = add('identical');
    const differing = add('differing');
    const symlinked = add('symlinked-reference');
    const file = 'scratch/copy.bin';
    const data = Buffer.alloc(150_000, 0x81);
    const changed = Buffer.from(data);
    changed[130_000] = 0xff;
    writeIn(f.cwd, file, data);
    writeIn(identical, file, data);
    writeIn(differing, file, changed);
    writeIn(symlinked, 'scratch/linked/copy.bin', data);
    mkdirSync(path.join(f.cwd, 'outside'));
    writeIn(f.cwd, 'outside/copy.bin', data);
    symlinkSync(path.join(f.cwd, 'outside'), path.join(f.cwd, 'scratch/linked'));
    const rows = byPath(sweep({ apply: true }));
    expect(rows[identical]).toMatchObject({ action: 'removed', protectedIgnoredCount: 0 });
    expect(rows[differing]).toMatchObject({ action: 'kept', protectedIgnoredPaths: [file] });
    expect(rows[symlinked]).toMatchObject({ action: 'kept', protectedIgnoredPaths: ['scratch/linked/copy.bin'] });
    expect(readFileSync(path.join(f.cwd, file))).toEqual(data);
  });

  it('keeps a nested Git repository even inside an ignored disposable directory', () => {
    ignore('node_modules/');
    const dir = add('nested-git');
    const nested = path.join(dir, 'node_modules', 'repo');
    mkdirSync(nested, { recursive: true });
    f.g('-C', nested, 'init', '-q', '-b', 'main');
    const row = byPath(sweep({ apply: true }))[dir];
    expect(row).toMatchObject({ action: 'kept', protectedIgnoredCount: 0,
      reasons: ['contains nested Git metadata: "node_modules/repo/.git"'] });
    expect(existsSync(path.join(nested, '.git'))).toBe(true);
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

  it('removes a stashed worktree, reports its branch stash, and applies it from the primary checkout', () => {
    const named = add('named-stash');
    const detached = add('detached-stash', null);
    for (const dir of [named, detached]) {
      writeFileSync(path.join(dir, '.gitignore'), 'local');
      f.g('-C', dir, 'stash', 'push', '-qm', 'saved changes');
    }
    const oid = f.g('rev-parse', 'stash@{1}').trim();
    const before = f.g('stash', 'list');
    const rows = byPath(sweep({ apply: true }));
    expect(rows[named]).toMatchObject({ action: 'removed', uncommitted: 0,
      stashes: [{ branch: 'named-stash', selector: 'stash@{1}', oid, description: 'On named-stash: saved changes' }] });
    expect(rows[detached]).toMatchObject({ action: 'removed', uncommitted: 0, stashes: [] });
    expect(f.g('stash', 'list')).toBe(before);
    f.g('stash', 'apply', oid);
    expect(readFileSync(path.join(f.cwd, '.gitignore'), 'utf8')).toBe('local');
    expect(existsSync(named) || existsSync(detached)).toBe(false);
  });

  it('keeps existing Git operation markers and distinguishes old markers from recent ones', () => {
    const old = add('old-operation');
    const gitDir = dir => f.g('-C', dir, 'rev-parse', '--absolute-git-dir').trim();
    writeIn(gitDir(old), 'REBASE_HEAD', f.g('rev-parse', 'HEAD'));
    const future = now + 24 * HOUR_MS;
    const row = byPath(sweep({ apply: true, now: future }))[old];
    expect(row).toMatchObject({ action: 'kept',
      reasons: ['Possibly stale Git operation (at least 24h old, no detected worktree process): REBASE_HEAD'] });
    const recent = add('new-operation');
    writeIn(gitDir(recent), 'index.lock', '');
    expect(byPath(sweep({ apply: true }))[recent]).toMatchObject({ action: 'kept',
      reasons: ['Git operation in progress: index.lock'] });
    expect(existsSync(path.join(gitDir(recent), 'index.lock'))).toBe(true);
  });

  it('keeps detached changes at the exact origin default with zero unmerged commits', () => {
    const dir = add('detached-dirty', null);
    writeIn(dir, '.gitignore', 'staged');
    f.g('-C', dir, 'add', '.gitignore');
    writeIn(dir, 'draft', 'untracked');
    const report = sweep({ apply: true });
    expect(byPath(report)[dir]).toMatchObject({ action: 'kept', branch: null,
      head: report.repositories[0].originCommit, unmergedCommits: 0, uncommitted: 2,
      changes: [{ status: 'M ', path: '.gitignore' }, { status: '??', path: 'draft' }],
      reasons: ['2 uncommitted file(s)'] });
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
    ignore('node_modules/');
    const dir = add('landed-branch');
    const oid = commitIn(dir);
    writeIn(dir, '.gitignore', 'saved local edit');
    f.g('-C', dir, 'stash', 'push', '-qm', 'linked edit');
    writeIn(dir, 'node_modules/pkg/index.js', 'rebuildable');
    const result = mergeThroughPlugin('-C', f.cwd, 'merge', '--ff-only', 'landed-branch');
    expect(result.status, result.stderr).toBe(0);
    expect(result.stderr).toContain(`Removed landed worktree ${dir}`);
    expect(result.stderr).toContain('On landed-branch: linked edit');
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
