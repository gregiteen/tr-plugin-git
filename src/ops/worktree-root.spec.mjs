import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fixture } from '../../test/phase2-fixtures.mjs';

const cli = new URL('../../cli.mjs', import.meta.url);
const entry = "const { run } = await import(process.argv[1]); await run(['node','total-recall','git',...process.argv.slice(2)]);";

describe('worktree root on real Git repositories', () => {
  let f, sandbox, root, parent, head;
  beforeEach(() => {
    f = fixture();
    sandbox = realpathSync(mkdtempSync(path.join(os.tmpdir(), 'git-worktree-root-')));
    root = path.join(sandbox, 'shared root');
    parent = path.join(root, path.basename(f.cwd));
    f.env.GIT_CONFIG_GLOBAL = path.join(sandbox, 'gitconfig');
    f.env.GIT_PLUGIN_TEST_REPOS = JSON.stringify([f.cwd]);
    f.env.TR_GLOBAL_BRAIN_DIR = path.join(sandbox, 'brain');
    f.g('config', '--global', 'totalrecall.worktreeRoot', root);
    head = f.commit();
  });
  afterEach(() => {
    f.cleanup();
    rmSync(sandbox, { recursive: true, force: true });
  });

  function invoke(args, input) {
    return spawnSync(process.execPath, ['--input-type=module', '-e', entry, '--', cli.href, ...args], {
      cwd: f.cwd, env: f.env, input, encoding: 'utf8', timeout: 50000, maxBuffer: 8 * 1024 * 1024,
    });
  }
  const run = (...args) => invoke(args);
  function json(...args) {
    const result = run(...args, '--json');
    expect(result.status, result.stdout + result.stderr).toBe(0);
    return JSON.parse(result.stdout);
  }
  function addLegacy(name, branch) {
    const file = path.join(sandbox, name);
    mkdirSync(path.dirname(file), { recursive: true });
    f.g('worktree', 'add', '-q', ...(branch ? ['-b', branch] : ['--detach']), file);
    return file;
  }

  it('uses one global setting and reports the portable default', () => {
    f.g('config', 'totalrecall.worktreeRoot', path.join(sandbox, 'wrong'));
    expect(json('worktree-root')).toEqual({ ok: true, root, source: 'totalrecall.worktreeRoot' });
    expect(run('worktree-root').stdout.trim()).toBe(root);
    f.g('config', '--global', '--unset', 'totalrecall.worktreeRoot');
    f.env.HOME = sandbox;
    expect(json('worktree-root')).toEqual({ ok: true, root: path.join(sandbox, '.worktrees'), source: 'default' });
  });

  it('fails closed when a required external worktree volume is absent or on the home volume', () => {
    f.g('config', '--global', 'totalrecall.worktreeRequireExternal', 'true');
    expect(run('worktree-create', 'missing-volume').status).toBe(1);
    expect(existsSync(root)).toBe(false);
    mkdirSync(root);
    const result = run('worktree-create', 'internal-volume');
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('External worktree volume is unavailable');
    expect(existsSync(parent)).toBe(false);
    f.g('config', '--global', 'totalrecall.worktreeRequireExternal', 'false');
    expect(run('worktree-create', 'allowed').status).toBe(0);
  });

  it('creates detached, new-branch and existing-branch worktrees by name', () => {
    expect(json('worktree-create', 'first pass', '--base', 'main')).toMatchObject({
      path: path.join(parent, 'first pass'), head, detached: true,
    });
    expect(run('worktree-create', 'branch-pass', '--branch', 'topic/new').stdout.trim()).toBe(path.join(parent, 'branch-pass'));
    expect(f.g('-C', path.join(parent, 'branch-pass'), 'symbolic-ref', '--short', 'HEAD').trim()).toBe('topic/new');
    f.g('branch', 'resume', 'main');
    expect(json('worktree-create', 'resume-test', '--existing-branch', 'resume')).toMatchObject({ head, detached: false });
  });

  it('rejects absolute and relative path names and symlinked repository folders', () => {
    for (const name of [sandbox, '../escape', 'nested/name', 'nested\\name', '..']) {
      expect(run('worktree-create', name).status).toBe(1);
    }
    mkdirSync(root);
    symlinkSync(sandbox, parent, 'dir');
    expect(run('worktree-create', 'escape').status).toBe(1);
    expect(existsSync(path.join(sandbox, 'escape'))).toBe(false);
  });

  it('guards raw worktree add with positional options, -C and physical paths, while Git move and remove still work', () => {
    mkdirSync(root);
    const outside = path.join(sandbox, 'outside');
    const nested = path.join(f.cwd, 'nested');
    mkdirSync(nested);
    symlinkSync(sandbox, path.join(root, 'escape'), 'dir');
    for (const args of [
      ['worktree', 'add', '-b', 'topic/ref', outside, 'main'],
      ['-C', 'nested', 'worktree', 'add', '--lock', '--reason', 'notes', '--', path.relative(nested, outside), 'main'],
      ['worktree', 'add', '--detach', path.join(root, 'escape', 'outside')],
      ['worktree', 'add', path.join(sandbox, 'shared root backup', 'escape')],
    ]) {
      const verdict = run(...args);
      expect(verdict.status, verdict.stderr).toBe(1);
      expect(verdict.stderr).toContain('Use total-recall git worktree-create <name>');
    }
    expect(existsSync(outside)).toBe(false);
    const raw = path.join(root, 'raw');
    expect(run('-C', 'nested', 'worktree', 'add', '-d', path.relative(nested, raw), 'main').status).toBe(0);
    expect(run('worktree', 'move', raw, outside).status).toBe(0);
    expect(run('worktree', 'remove', outside).status).toBe(0);
    expect(run('worktree', 'add', '-qb', 'raw-branch', raw, 'main').status).toBe(0);
    expect(run('worktree', 'remove', raw).status).toBe(0);
  });

  it('previews and moves dirty and detached worktrees, resolving repeated legacy names', () => {
    const first = addLegacy('old-a/copy', 'old-branch');
    const second = addLegacy('old-b/copy');
    writeFileSync(path.join(first, 'file'), 'local changes');
    writeFileSync(path.join(second, 'detached'), 'keep this commit');
    f.g('-C', second, 'add', 'detached');
    f.g('-C', second, 'commit', '-qm', 'Detached work');
    const unique = f.g('-C', second, 'rev-parse', 'HEAD').trim();
    const preview = json('worktree-relocate');
    expect(preview.worktrees.map(row => row.action)).toEqual(['would-move', 'would-move']);
    expect(existsSync(root)).toBe(false);
    const applied = json('worktree-relocate', '--apply');
    const moved = Object.fromEntries(applied.worktrees.map(row => [row.path, row]));
    for (const row of Object.values(moved)) {
      expect(row).toMatchObject({ action: 'moved', insideRoot: true });
      expect(path.dirname(row.destination)).toBe(parent);
      expect(existsSync(row.path)).toBe(false);
    }
    expect(readFileSync(path.join(moved[first].destination, 'file'), 'utf8')).toBe('local changes');
    expect(f.g('-C', moved[second].destination, 'rev-parse', 'HEAD').trim()).toBe(unique);
    expect(json('worktree-relocate', '--apply').worktrees.every(row => row.insideRoot && row.action === 'kept')).toBe(true);
  });

  it('keeps a worktree with a live cwd or open file, and another with Git operation markers', async () => {
    const active = addLegacy('active');
    const open = addLegacy('open-file');
    const busy = addLegacy('operation');
    const missing = addLegacy('missing');
    rmSync(missing, { recursive: true });
    const gitDir = f.g('-C', busy, 'rev-parse', '--absolute-git-dir').trim();
    writeFileSync(path.join(gitDir, 'MERGE_HEAD'), head + '\n');
    const heredoc = "const fs = require('node:fs'); const fd = fs.openSync(fs.readFileSync(0, 'utf8'), 'r'); console.log(fd); setInterval(() => {}, 1000);";
    const child = spawn(process.execPath, ['-e', heredoc], { cwd: active, stdio: ['pipe', 'pipe', 'ignore'] });
    const exited = once(child, 'exit');
    child.stdin.end(path.join(open, 'file'));
    try {
      await once(child.stdout, 'data');
      const results = Object.fromEntries(json('worktree-relocate', '--apply').worktrees.map(row => [row.path, row]));
      for (const dir of [active, open, busy]) expect(results[dir]).toMatchObject({ action: 'kept', insideRoot: false });
      expect(results[active].reasons).toContain('running process uses the worktree');
      expect(results[open].reasons).toContain('running process uses the worktree');
      expect(results[busy].reasons).toContain('Git operation in progress: MERGE_HEAD');
      expect(results[missing].reasons).toContain('worktree directory is missing');
    } finally { child.kill(); await exited; }
  });

  it('reports both placements in fleet and sweep', () => {
    f.g('init', '-q', '--bare', '-b', 'main', path.join(sandbox, 'remote.git'));
    f.g('remote', 'add', 'origin', path.join(sandbox, 'remote.git'));
    f.g('push', '-qu', 'origin', 'main');
    const outside = addLegacy('outside');
    const inside = json('worktree-create', 'inside').path;
    const sweep = json('worktree-sweep').repositories[0].worktrees;
    const fleet = json('fleet').nodes[0].repositories[0].worktrees;
    for (const rows of [sweep, fleet]) expect(rows).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: inside, insideRoot: true, placement: 'inside the worktree root' }),
      expect.objectContaining({ path: outside, insideRoot: false, placement: 'outside the worktree root' }),
    ]));
    expect(run('worktree-sweep').stdout).toContain('outside the worktree root');
  });

  it('removes only landed, clean worktrees and preserves their branch refs', () => {
    const landed = json('worktree-create', 'landed', '--branch', 'landed').path;
    const dirty = json('worktree-create', 'dirty').path;
    const unmerged = json('worktree-create', 'unmerged').path;
    writeFileSync(path.join(dirty, 'local'), 'local changes');
    f.g('-C', unmerged, 'commit', '--allow-empty', '-qm', 'Unpublished checkpoint');
    expect(json('worktree-remove', dirty, '--if-landed')).toMatchObject({ removed: false, reason: expect.stringContaining('uncommitted') });
    expect(json('worktree-remove', unmerged, '--if-landed')).toMatchObject({ removed: false, reason: expect.stringContaining('outside the default branch') });
    expect(json('worktree-remove', landed, '--if-landed')).toMatchObject({ removed: true });
    expect(f.g('rev-parse', 'refs/heads/landed').trim()).toBe(head);
    expect(existsSync(landed)).toBe(false);
  });

  it('handles the Claude Code hook protocol and reopens its retained branch', () => {
    const hook = (action, event) => invoke(['worktree-claude-hook', action], JSON.stringify(event));
    const create = { hook_event_name: 'WorktreeCreate', name: 'topic' };
    const target = path.join(parent, 'worktree-topic');
    const runCreate = () => {
      const result = hook('create', create);
      expect(result.status, result.stderr).toBe(0);
      expect(result.stdout).toBe(target + '\n');
    };
    runCreate();
    runCreate();
    const remove = { hook_event_name: 'WorktreeRemove', worktree_path: target };
    writeFileSync(path.join(target, 'local'), 'local changes');
    expect(hook('remove', remove).status).toBe(1);
    expect(existsSync(target)).toBe(true);
    rmSync(path.join(target, 'local'));
    expect(hook('remove', remove).status).toBe(0);
    expect(existsSync(target)).toBe(false);
    runCreate();
  });
});
