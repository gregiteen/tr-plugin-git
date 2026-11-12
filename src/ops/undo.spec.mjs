import { existsSync, readFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fixture } from '../../test/phase2-fixtures.mjs';
import { destructive, guards, operations } from './undo.mjs';
import { stateStore } from './_support.mjs';

describe('undo snapshots', () => {
  let f;
  beforeEach(() => { f = fixture(); f.commit(); vi.spyOn(console, 'log').mockImplementation(() => {}); vi.spyOn(console, 'error').mockImplementation(() => {}); });
  afterEach(() => { f.cleanup(); vi.restoreAllMocks(); });
  const before = (...args) => guards[0].before(args, f.ctx);
  it('recognizes the required destructive commands and skips dry runs and help', () => {
    for (const args of [['reset', '--hard'], ['checkout', '--', 'file'], ['restore', 'file'], ['clean', '-fd'], ['branch', '-D', 'topic'], ['stash', 'drop'], ['stash', 'clear'], ['rebase', 'main'], ['filter-branch'], ['update-ref', '-d', 'refs/heads/topic']]) expect(destructive(args)).toBe(true);
    for (const args of [['status'], ['reset', '--soft'], ['checkout', 'main'], ['clean', '-nd'], ['rebase', '-h'], ['stash', 'list']]) expect(destructive(args)).toBe(false);
  });
  it('restores refs, staged and unstaged content after reset --hard', async () => {
    const original = f.g('rev-parse', 'HEAD').trim();
    f.write('file', 'staged\n'); f.g('add', 'file'); f.write('file', 'working\n');
    expect(await before('reset', '--hard')).toBeUndefined();
    f.g('reset', '--hard');
    expect(await operations.undo.run([], f.ctx)).toBe(0);
    expect(f.g('rev-parse', 'HEAD').trim()).toBe(original);
    expect(f.g('show', ':file')).toBe('staged\n');
    expect(readFileSync(path.join(f.cwd, 'file'), 'utf8')).toBe('working\n');
    expect(f.g('status', '--porcelain')).toBe('MM file\n');
    const ledger = (await stateStore(f.ctx)).read([]);
    expect(ledger.map(e => e.type)).toEqual(['git.snapshot', 'git.snapshot', 'git.undo']);
    expect(f.g('for-each-ref', '--format=%(refname)', 'refs/git-plugin/undo')).toContain('refs/git-plugin/undo');
  });
  it('snapshots a conflicted merge so a side can be taken, and undo brings the conflicted file back', async () => {
    f.g('checkout', '-qb', 'side'); f.write('file', 'side\n'); f.g('commit', '-qam', 'side');
    f.g('checkout', '-q', 'main'); f.write('file', 'main\n'); f.g('commit', '-qam', 'main');
    expect(f.ctx.git(['merge', 'side']).status).not.toBe(0);
    const conflicted = readFileSync(path.join(f.cwd, 'file'), 'utf8');
    expect(conflicted).toContain('<<<<<<<');
    expect(await before('checkout', '--theirs', '--', 'file')).toBeUndefined();
    f.g('checkout', '--theirs', '--', 'file');
    expect(readFileSync(path.join(f.cwd, 'file'), 'utf8')).toBe('side\n');
    expect(await operations.undo.run([], f.ctx)).toBe(0);
    expect(readFileSync(path.join(f.cwd, 'file'), 'utf8')).toBe(conflicted);
  });
  it('restores untracked files after clean without changing the index', async () => {
    f.write('untracked', 'keep me\n');
    const index = f.g('write-tree');
    await before('clean', '-fd');
    expect(f.g('write-tree')).toBe(index);
    f.g('clean', '-fd');
    expect(existsSync(path.join(f.cwd, 'untracked'))).toBe(false);
    expect(await operations.undo.run([], f.ctx)).toBe(0);
    expect(readFileSync(path.join(f.cwd, 'untracked'), 'utf8')).toBe('keep me\n');
    expect(f.g('status', '--porcelain')).toBe('?? untracked\n');
  });
  it('restores ignored files removed with clean -x', async () => {
    f.commit('.gitignore', 'ignored\n'); f.write('ignored', 'ignored content');
    await before('clean', '-fdx'); f.g('clean', '-fdx');
    expect(await operations.undo.run([], f.ctx)).toBe(0);
    expect(readFileSync(path.join(f.cwd, 'ignored'), 'utf8')).toBe('ignored content');
  });
  it('restores deleted branches and the whole stash stack', async () => {
    f.g('branch', 'topic');
    f.write('file', 'stash one'); f.g('stash', 'push', '-m', 'one');
    f.write('file', 'stash two'); f.g('stash', 'push', '-m', 'two');
    const stashes = f.g('stash', 'list', '--format=%H');
    await before('stash', 'clear');
    const first = (await stateStore(f.ctx)).read([])[0];
    f.g('stash', 'clear'); f.g('branch', '-D', 'topic');
    expect(await operations.undo.run([first.id], f.ctx)).toBe(0);
    expect(f.g('stash', 'list', '--format=%H')).toBe(stashes);
    expect(f.g('rev-parse', 'topic')).toBe(f.g('rev-parse', 'HEAD'));
  });
  it('lists events, scopes events to the worktree and refuses missing state', async () => {
    await before('reset', '--hard');
    expect(await operations.undo.run(['--list'], f.ctx)).toBe(0);
    expect(JSON.parse(console.log.mock.calls.at(-1)[0]).events).toHaveLength(1);
    expect(await operations.undo.run(['unknown'], f.ctx)).toBe(1);
    delete f.env.TR_PLUGIN_STATE_DIR;
    expect((await before('reset', '--hard')).refuse).toContain('Cannot save');
  });
  it('refuses before destructive commands if the index cannot be saved', async () => {
    mkdirSync(path.join(f.cwd, 'dir'));
    const ctx = { ...f.ctx, git: (args, opts) => args.includes('stash') && args.includes('create') ? { status: 1 } : f.ctx.git(args, opts) };
    f.write('file', 'changed');
    expect((await guards[0].before(['reset', '--hard'], ctx)).refuse).toContain('Cannot save');
    expect(readFileSync(path.join(f.cwd, 'file'), 'utf8')).toBe('changed');
  });
});
