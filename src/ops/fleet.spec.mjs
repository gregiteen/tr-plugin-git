import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fixture } from '../../test/phase2-fixtures.mjs';
import { registeredRepositories } from './_registry.mjs';
import { inspectRepository, operations } from './fleet.mjs';
import { operations as unmergedOperations } from './unmerged.mjs';

describe('fleet and where', () => {
  let f;
  beforeEach(() => { f = fixture(); f.commit(); f.env.GIT_PLUGIN_TEST_REPOS = JSON.stringify([f.cwd]); vi.spyOn(console, 'log').mockImplementation(() => {}); vi.spyOn(console, 'error').mockImplementation(() => {}); });
  afterEach(() => { f.cleanup(); vi.restoreAllMocks(); });
  const result = () => JSON.parse(console.log.mock.calls.at(-1)[0]);
  it('reads all registered repositories and supports the registry-file fallback', () => {
    expect(registeredRepositories(f.ctx)).toEqual({ directories: [f.cwd], errors: [] });
    f.env.GIT_PLUGIN_TEST_REGISTRY_FALLBACK = '1';
    f.env.GIT_PLUGIN_REGISTRY_FILE = path.join(f.cwd, 'registry.json');
    writeFileSync(f.env.GIT_PLUGIN_REGISTRY_FILE, JSON.stringify({ repositories: [
      { kind: 'global', path: null },
      { name: 'global', kind: 'project', projectPath: f.cwd },
      f.cwd,
      { name: 'broken-fallback', path: 7 },
    ] }));
    expect(registeredRepositories(f.ctx)).toEqual({
      directories: [f.cwd],
      errors: [expect.objectContaining({ row: 4, name: 'broken-fallback' })],
    });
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
  it('scans a dirty, unpushed linked worktree from the current Core list', async () => {
    const linked = path.join(f.cwd, 'linked');
    f.g('init', '-q', '--bare', 'remote.git');
    f.g('remote', 'add', 'origin', path.join(f.cwd, 'remote.git'));
    f.g('push', '-qu', 'origin', 'main');
    f.g('worktree', 'add', '-qb', 'feature', linked);
    f.g('-C', linked, 'branch', '--set-upstream-to=origin/main');
    writeFileSync(path.join(linked, 'feature.txt'), 'committed work');
    f.g('-C', linked, 'add', 'feature.txt');
    f.g('-C', linked, 'commit', '-qm', 'Feature work');
    writeFileSync(path.join(linked, 'draft.txt'), 'dirty work');
    f.env.GIT_PLUGIN_TEST_BRAIN_LIST = JSON.stringify([
      { kind: 'global', name: 'global', path: null },
      { kind: 'project', name: 'linked', path: linked },
    ]);

    expect(await operations.fleet.run([], f.ctx)).toBe(0);
    expect(result()).toMatchObject({ ok: true, nodes: [{ repositories: [
      { path: linked, dirty: true, unpushed: 1, unmerged: 2, worktrees: [{
        path: linked, branch: 'feature', exists: true, unmergedCommits: 1, uncommitted: 1, inUse: false,
        lastCommitAt: expect.any(String), sizeBytes: expect.any(Number),
      }] },
    ], errors: [] }] });

    expect(await unmergedOperations.unmerged.run(['--registered'], f.ctx)).toBe(0);
    expect(result()).toMatchObject({ ok: true, outstanding: 2, repositories: [{
      path: linked,
      branches: [{ branch: 'feature', commits: 1, pushed: false }],
      worktrees: [{ path: linked, branch: 'feature', uncommitted: 1 }],
    }] });
  });
  it.each(['fleet', 'where', 'unmerged'])('keeps valid rows and identifies each malformed entry in %s text and JSON', async command => {
    const commit = f.g('rev-parse', 'HEAD').trim();
    f.g('checkout', '-qb', 'left-behind');
    f.commit('branch-file', 'work');
    f.env.GIT_PLUGIN_TEST_BRAIN_LIST = JSON.stringify([
      { kind: 'global', name: 'global', path: null },
      { kind: 'project', name: 'broken-project', path: null },
      { kind: 'project', path: f.cwd },
      'relative/repo',
      null,
      { root: f.cwd },
    ]);
    const run = command === 'unmerged' ? unmergedOperations.unmerged.run : operations[command].run;
    const args = { fleet: [], where: [commit, '--local'], unmerged: ['--registered'] }[command];
    expect(await run(args, f.ctx)).toBe(1);
    const report = result();
    expect(report.ok).toBe(false);
    const { repositories, errors } = command === 'unmerged'
      ? { repositories: report.repositories, errors: report.registryErrors }
      : report.nodes[0];
    const validResult = {
      fleet: { unmerged: 1 },
      where: { checkouts: [f.cwd] },
      unmerged: { outstanding: 1 },
    }[command];
    expect(repositories).toEqual([expect.objectContaining({ path: f.cwd, ...validResult })]);
    expect(errors).toEqual([
      expect.objectContaining({ row: 2, name: 'broken-project', error: expect.stringContaining('absolute') }),
      expect.objectContaining({ row: 4, path: 'relative/repo', error: expect.stringContaining('absolute') }),
      expect.objectContaining({ row: 5, error: expect.stringContaining('absolute') }),
    ]);

    expect(await run(args, { ...f.ctx, json: false })).toBe(1);
    const output = console.log.mock.calls.at(-1)[0];
    for (const value of [f.cwd, 'broken-project', 'relative/repo', 'row 5', 'absolute']) expect(output).toContain(value);
  });
  it('retains a peer partial report through the Mesh exit 1 envelope', async () => {
    const report = {
      node: 'fixture-partial',
      repositories: [{ path: '/fixture/valid', dirty: true }],
      errors: [{ row: 2, name: 'broken-peer-project', error: 'Project registry row 2 ("broken-peer-project") has an invalid repository path; expected an absolute path' }],
    };
    f.env.GIT_PLUGIN_TEST_NODES = JSON.stringify([
      { hostname: report.node }, { hostname: 'fixture-failed' }, { hostname: 'fixture-malformed' },
    ]);
    f.env.GIT_PLUGIN_TEST_MESH_REPLIES = JSON.stringify({
      [report.node]: { exitCode: 1, success: false, stdout: JSON.stringify({ ok: false, nodes: [report] }) },
      'fixture-failed': { exitCode: 1, success: false, stdout: JSON.stringify({ ok: false, error: 'Registry unavailable' }) },
      'fixture-malformed': { exitCode: 1, success: false, stdout: JSON.stringify({ ok: false, nodes: [{ node: 'fixture-malformed', repositories: [null], errors: [{}] }] }) },
    });
    expect(await operations.fleet.run(['--all-nodes'], f.ctx)).toBe(1);
    expect(result()).toMatchObject({ ok: false, nodes: [
      expect.any(Object), report,
      ...['fixture-failed', 'fixture-malformed'].map(node => ({
        node, repositories: [], errors: [{ error: 'Node is unavailable or returned no valid report' }],
      })),
    ] });
    expect(await operations.fleet.run(['--all-nodes'], { ...f.ctx, json: false })).toBe(1);
    const output = console.log.mock.calls.at(-1)[0];
    for (const value of ['/fixture/valid', 'broken-peer-project', 'Node is unavailable or returned no valid report']) expect(output).toContain(value);
  });
  it('diagnoses an entirely malformed live list without falling back to the file', () => {
    f.env.GIT_PLUGIN_TEST_REPOS = JSON.stringify(['relative/repository']);
    f.env.GIT_PLUGIN_REGISTRY_FILE = path.join(f.cwd, 'registry.json');
    writeFileSync(f.env.GIT_PLUGIN_REGISTRY_FILE, JSON.stringify([f.cwd]));
    expect(registeredRepositories(f.ctx)).toEqual({
      directories: [],
      errors: [expect.objectContaining({ row: 1, path: 'relative/repository' })],
    });
  });
});
