import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { fixture } from '../../test/phase2-fixtures.mjs';
import { checkSecrets, fingerprints, matchFingerprints } from './secret-firewall.mjs';

describe('secret firewall', () => {
  let f;
  beforeEach(() => { f = fixture(); f.env.GIT_PLUGIN_TEST_SECRETS = JSON.stringify({ ACCESS_TOKEN: 'fixture-secret-token', SHORT: 'tiny' }); });
  afterEach(() => f.cleanup());
  it('keeps only hashes and finds embedded and repeated values without returning values', () => {
    const hashes = fingerprints(f.ctx);
    expect(hashes).toEqual([{ key: 'ACCESS_TOKEN', length: 20, hash: expect.stringMatching(/^[a-f0-9]{64}$/) }]);
    expect(JSON.stringify(hashes)).not.toContain('fixture-secret-token');
    expect(matchFingerprints('prefix=fixture-secret-token;suffix', hashes)).toEqual(['ACCESS_TOKEN']);
    expect(matchFingerprints('tiny', hashes)).toEqual([]);
  });
  it('refuses a staged secret and scans binary blobs', () => {
    f.commit();
    f.write('binary', Buffer.from('\0fixture-secret-token\0'));
    f.g('add', 'binary');
    expect(checkSecrets(['commit', '--amend'], f.ctx)).toEqual({ refuse: 'Auth secret match: ACCESS_TOKEN' });
  });
  it('reloads hashes after rotation and accepts a clean staged diff', () => {
    f.commit(); f.write('file', 'fixture-secret-token'); f.g('add', 'file');
    expect(checkSecrets(['commit'], f.ctx)?.refuse).toContain('ACCESS_TOKEN');
    f.env.GIT_PLUGIN_TEST_SECRETS = JSON.stringify({ ACCESS_TOKEN: 'rotated-fixture-token' });
    expect(checkSecrets(['commit'], f.ctx)).toBeUndefined();
  });
  it('scans an outgoing commit even when a later commit removes the secret', () => {
    f.commit();
    f.g('init', '--bare', 'remote.git'); f.g('remote', 'add', 'origin', './remote.git');
    f.g('push', '-q', 'origin', 'main');
    f.commit('file', 'fixture-secret-token'); f.commit('file', 'clean now');
    expect(checkSecrets(['push', 'origin', 'main'], f.ctx)?.refuse).toBe('Auth secret match: ACCESS_TOKEN');
  });
  it('fails closed on auth or git errors and ignores help and other commands', () => {
    f.env.GIT_PLUGIN_TEST_SERVICE_FAIL = '1';
    expect(checkSecrets(['commit'], f.ctx)?.refuse).toContain('could not complete');
    expect(checkSecrets(['commit', '-h'], f.ctx)).toBeUndefined();
    expect(checkSecrets(['status'], f.ctx)).toBeUndefined();
  });
  it('finds the secret after global git options', () => {
    f.commit(); f.write('file', 'fixture-secret-token'); f.g('add', 'file');
    expect(checkSecrets(['-C', f.cwd, 'commit', '--amend'], f.ctx)?.refuse).toContain('ACCESS_TOKEN');
  });
  it('checks the prospective -a and path indexes without changing the real index', () => {
    f.commit(); f.write('file', 'fixture-secret-token');
    const tree = f.g('write-tree');
    expect(checkSecrets(['commit', '-am', 'safe message'], f.ctx)?.refuse).toContain('ACCESS_TOKEN');
    expect(checkSecrets(['commit', '--amend', '--', 'file'], f.ctx)?.refuse).toContain('ACCESS_TOKEN');
    expect(f.g('write-tree')).toBe(tree);
    expect(checkSecrets(['commit', '--interactive'], f.ctx)?.refuse).toContain('could not complete');
    expect(checkSecrets(['commit', '--amend', '-am', '-h'], f.ctx)?.refuse).toContain('ACCESS_TOKEN');
  });
  it('does not treat message text as commit flags', () => {
    f.commit(); f.write('file', 'fixture-secret-token');
    expect(checkSecrets(['commit', '-mcontains-a', '--allow-empty'], f.ctx)).toBeUndefined();
  });
  it('protects passthrough commits through the real CLI registry without printing the value', () => {
    f.commit(); f.write('file', 'fixture-secret-token'); f.g('add', 'file');
    const head = f.g('rev-parse', 'HEAD');
    const cli = new URL('../../cli.mjs', import.meta.url).href;
    const code = `import { run } from ${JSON.stringify(cli)}; await run(['node', 'total-recall', 'git-sentinel', 'commit', '--amend', '--no-edit']);`;
    const result = spawnSync(process.execPath, ['--input-type=module', '-e', code], { cwd: f.cwd, env: f.env, encoding: 'utf8' });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('ACCESS_TOKEN');
    expect(result.stdout + result.stderr).not.toContain('fixture-secret-token');
    expect(f.g('rev-parse', 'HEAD')).toBe(head);
  });
});
