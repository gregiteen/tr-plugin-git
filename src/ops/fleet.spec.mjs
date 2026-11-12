import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fixture } from '../../test/phase2-fixtures.mjs';
import { inspectRepository, operations, registeredRepositories } from './fleet.mjs';

describe('fleet and where', () => {
  let f;
  beforeEach(() => { f = fixture(); f.commit(); f.env.GIT_PLUGIN_TEST_REPOS = JSON.stringify([f.cwd]); vi.spyOn(console, 'log').mockImplementation(() => {}); vi.spyOn(console, 'error').mockImplementation(() => {}); });
  afterEach(() => { f.cleanup(); vi.restoreAllMocks(); });
  const result = () => JSON.parse(console.log.mock.calls.at(-1)[0]);
  it('reads all registered repositories and supports the registry-file fallback', () => {
    expect(registeredRepositories(f.ctx)).toEqual([f.cwd]);
    f.env.GIT_PLUGIN_TEST_REGISTRY_FALLBACK = '1';
    f.env.GIT_PLUGIN_REGISTRY_FILE = path.join(f.cwd, 'registry.json');
    writeFileSync(f.env.GIT_PLUGIN_REGISTRY_FILE, JSON.stringify([{ path: f.cwd }, { path: f.cwd }]));
    expect(registeredRepositories(f.ctx)).toEqual([f.cwd]);
  });
  it('counts branches and worktrees that hold work outside the default branch', () => {
    expect(inspectRepository(f.cwd, f.ctx).unmerged).toBe(0);
    f.g('checkout', '-qb', 'side'); f.commit('side', 'work'); f.g('checkout', '-q', 'main');
    expect(inspectRepository(f.cwd, f.ctx).unmerged).toBe(1);
  });
  it('reports dirty and unknown sync state without an upstream', async () => {
    f.write('new file', 'dirty');
    expect(await operations.fleet.run([], f.ctx)).toBe(0);
    expect(result().nodes[0].repositories[0]).toMatchObject({ dirty: true, unpushed: null, behind: null, diverged: null });
  });
  it('reports ahead, behind and diverged against local remote refs', () => {
    const base = f.g('rev-parse', 'HEAD').trim();
    f.g('init', '--bare', 'remote.git'); f.g('remote', 'add', 'origin', './remote.git'); f.g('push', '-qu', 'origin', 'main');
    f.commit('file', 'ahead');
    expect(inspectRepository(f.cwd, f.ctx)).toMatchObject({ unpushed: 1, behind: 0, diverged: false });
    f.g('checkout', '-qb', 'remote-side', base); f.commit('other', 'remote');
    const remote = f.g('rev-parse', 'HEAD').trim();
    f.g('checkout', '-q', 'main'); f.g('update-ref', 'refs/remotes/origin/main', remote);
    expect(inspectRepository(f.cwd, f.ctx)).toMatchObject({ unpushed: 1, behind: 1, diverged: true });
  });
  it('finds stale stashes and missing worktrees without claiming locked trees are abandoned', () => {
    const old = '2020-01-01T00:00:00Z';
    f.env.GIT_COMMITTER_DATE = old; f.write('file', 'stashed'); f.g('stash', 'push', '-m', 'old stash');
    delete f.env.GIT_COMMITTER_DATE;
    const tree = path.join(f.cwd, 'linked');
    f.g('worktree', 'add', '--detach', tree); rmSync(tree, { recursive: true, force: true });
    const report = inspectRepository(f.cwd, f.ctx);
    expect(report.staleStashes).toHaveLength(1);
    expect(report.abandonedWorktrees).toEqual([expect.objectContaining({ path: tree, reason: 'missing-or-prunable' })]);
  });
  it('keeps node errors and returns nonzero for incomplete fleet results', async () => {
    f.env.GIT_PLUGIN_TEST_NODES = JSON.stringify([{ hostname: 'fixture-online' }, { hostname: 'fixture-offline', online: false }]);
    f.env.GIT_PLUGIN_TEST_MESH_REPLIES = JSON.stringify({ 'fixture-online': { exitCode: 0, stdout: JSON.stringify({ ok: true, nodes: [{ node: 'fixture-online', repositories: [], errors: [] }] }) } });
    expect(await operations.fleet.run(['--all-nodes'], f.ctx)).toBe(1);
    expect(result().nodes.map(n => n.node)).toContain('fixture-online');
    expect(result().nodes.find(n => n.node === 'fixture-offline').errors).toHaveLength(1);
  });
  it('finds the commit in linked checkouts and remote nodes with bounded remote quoting', async () => {
    const commit = f.g('rev-parse', 'HEAD').trim();
    const linked = path.join(f.cwd, 'linked'); f.g('worktree', 'add', '--detach', linked);
    f.env.GIT_PLUGIN_TEST_NODES = JSON.stringify([{ hostname: 'fixture-peer' }]);
    f.env.GIT_PLUGIN_TEST_MESH_LOG = path.join(f.cwd, 'mesh.log');
    f.env.GIT_PLUGIN_TEST_MESH_REPLIES = JSON.stringify({ 'fixture-peer': { exitCode: 0, stdout: JSON.stringify({ ok: true, nodes: [{ node: 'fixture-peer', repositories: [{ path: '/fixture/repo', checkouts: ['/fixture/repo'], refs: ['refs/heads/main'] }], errors: [] }] }) } });
    expect(await operations.where.run([commit], f.ctx)).toBe(0);
    expect(result().nodes[0].repositories[0].checkouts).toEqual(expect.arrayContaining([f.cwd, linked]));
    expect(result().nodes).toHaveLength(2);
    expect(readFileSync(f.env.GIT_PLUGIN_TEST_MESH_LOG, 'utf8')).toContain('--local');
    expect(await operations.where.run([';touch bad'], f.ctx)).toBe(1);
  });
  it('reports missing registry entries as unavailable and does not invent a match', async () => {
    f.env.GIT_PLUGIN_TEST_REPOS = JSON.stringify([path.join(f.cwd, 'missing')]);
    expect(await operations.fleet.run([], f.ctx)).toBe(1);
    expect(result().nodes[0].repositories[0].dirty).toBeNull();
    expect(await operations.where.run(['deadbeef', '--local'], f.ctx)).toBe(1);
    expect(result().nodes[0].repositories).toEqual([]);
  });
  it('marks a registered folder that is not a git repository without failing', async () => {
    const plain = mkdtempSync(path.join(os.tmpdir(), 'git-plain-brain-'));
    try {
      f.env.GIT_PLUGIN_TEST_REPOS = JSON.stringify([f.cwd, plain]);
      expect(await operations.fleet.run([], f.ctx)).toBe(0);
      expect(result().nodes[0].repositories[1]).toMatchObject({ path: plain, notRepository: true });
      expect(result().nodes[0].errors).toEqual([]);
    } finally { rmSync(plain, { recursive: true, force: true }); }
  });
  it('rejects malformed registry paths instead of dropping them', () => {
    f.env.GIT_PLUGIN_TEST_REPOS = JSON.stringify(['relative/repository']);
    expect(() => registeredRepositories(f.ctx)).toThrow('invalid repository path');
  });
});
