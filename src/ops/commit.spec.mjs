import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { operations } from './commit.mjs';
import { fixture, realContext } from '../lib/spec-support.mjs';

describe('checked commit', () => {
  let f, ctx;
  beforeEach(() => {
    f = fixture();
    ctx = realContext(f);
    expect(ctx.git(['init', '-q', '-b', 'main']).status).toBe(0);
    ctx.git(['config', 'user.name', 'Fixture Person']);
    ctx.git(['config', 'user.email', 'fixture@example.com']);
    ctx.git(['config', 'commit.gpgsign', 'false']);
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => { vi.restoreAllMocks(); f.cleanup(); });
  const run = (...args) => operations.commit.run(args, ctx);
  const stage = (name, content) => {
    fs.writeFileSync(path.join(f.dir, name), content);
    expect(ctx.git(['add', '--', name]).status).toBe(0);
  };

  it('keeps -m, -a, --amend and path semantics, and never stages an untracked file', async () => {
    stage('a', 'one'); stage('b', 'one');
    expect(await run('-m', 'initial')).toBe(0);
    fs.writeFileSync(path.join(f.dir, 'a'), 'two');
    fs.writeFileSync(path.join(f.dir, 'b'), 'two');
    fs.writeFileSync(path.join(f.dir, 'untracked'), 'keep');
    expect(await run('-a', '-m', 'tracked')).toBe(0);
    expect(ctx.git(['status', '--porcelain']).stdout).toContain('?? untracked');
    expect(await run('--amend', '-m', 'amended')).toBe(0);
    expect(ctx.git(['log', '-1', '--format=%s']).stdout.trim()).toBe('amended');
    fs.writeFileSync(path.join(f.dir, 'a'), 'three');
    fs.writeFileSync(path.join(f.dir, 'b'), 'three');
    expect(await run('-m', 'one path', '--', 'a')).toBe(0);
    expect(ctx.git(['status', '--porcelain']).stdout).toContain(' M b');
    expect(ctx.git(['remote']).stdout).toBe('');
  });

  it('runs Git hooks and returns the failing hook status', async () => {
    stage('a', 'one');
    fs.writeFileSync(path.join(f.dir, '.git/hooks/pre-commit'), '#!/bin/sh\nexit 1\n', { mode: 0o700 });
    expect(await run('-m', 'blocked')).toBe(1);
    expect(ctx.git(['rev-parse', '--verify', 'HEAD']).status).not.toBe(0);
  });

  it.each(['user.name', 'user.email'])('refuses missing %s before commit', async key => {
    ctx.git(['config', '--unset', key]);
    const spy = vi.spyOn(ctx, 'git');
    expect(await run('-m', 'blocked')).toBe(1);
    expect(spy.mock.calls.some(([args]) => args[0] === 'commit')).toBe(false);
  });

  it.each(['fixture@host.local', 'fixture@host.lan', 'fixture@localhost', 'fixture@host'])('refuses machine email %s', async email => {
    ctx.git(['config', 'user.email', email]);
    expect(await run('-m', 'blocked')).toBe(1);
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('machine'));
  });

  it('refuses an environment identity that overrides safe config', async () => {
    f.env.GIT_AUTHOR_EMAIL = 'fixture@host.local';
    expect(await run('-m', 'blocked')).toBe(1);
  });

  it('refuses detached HEAD and unresolved conflicts', async () => {
    stage('a', 'main'); expect(await run('-m', 'initial')).toBe(0);
    ctx.git(['switch', '--detach']);
    expect(await run('--allow-empty', '-m', 'blocked')).toBe(1);
    ctx.git(['switch', 'main']); ctx.git(['switch', '-c', 'side']);
    stage('a', 'side'); expect(await run('-m', 'side')).toBe(0);
    ctx.git(['switch', 'main']); stage('a', 'changed'); expect(await run('-m', 'main')).toBe(0);
    expect(ctx.git(['merge', 'side']).status).toBe(1);
    expect(await run('-a', '-m', 'blocked')).toBe(1);
    expect(console.error).toHaveBeenLastCalledWith(expect.stringContaining('unresolved conflicts'));
  });

  it('passes arguments and inherited stdio unchanged; preserves Git errors', async () => {
    const native = ctx.git;
    ctx.git = vi.fn((args, options) => args[0] === 'commit' ? { status: 7 } : native(args, options));
    const args = ['--amend', '--no-edit', '--only', '--', 'a path'];
    expect(await operations.commit.run(args, ctx)).toBe(7);
    expect(ctx.git).toHaveBeenLastCalledWith(['commit', ...args], expect.objectContaining({ stdio: 'inherit', env: expect.objectContaining({ GIT_CONFIG_COUNT: '2' }) }));
    expect(args).toEqual(['--amend', '--no-edit', '--only', '--', 'a path']);
  });

  it('lets Git accept an explicit empty commit and fail an unknown option', async () => {
    expect(await run('--allow-empty', '-m', 'empty')).toBe(0);
    expect(await run('--no-such-option')).toBe(129);
  });

  it('fails closed when a pre-check cannot read repository state', async () => {
    const native = ctx.git;
    ctx.git = vi.fn((args, options) => args[0] === 'ls-files' ? { status: 128 } : native(args, options));
    expect(await run('-m', 'blocked')).toBe(1);
    expect(ctx.git.mock.calls.some(([args]) => args[0] === 'commit')).toBe(false);
  });
});
