import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { fixture } from '../../test/phase2-fixtures.mjs';
import { checkSecrets, scanText } from './secret-firewall.mjs';

describe('secret firewall', () => {
  let f;
  beforeEach(() => { f = fixture(); f.env.GIT_PLUGIN_TEST_SECRETS = JSON.stringify({ ACCESS_TOKEN: 'fixture-secret-token', SHORT: 'tiny' }); });
  afterEach(() => f.cleanup());
  it('asks the auth plugin once and gets key names, never values', () => {
    expect(scanText(f.ctx, 'prefix=fixture-secret-token;suffix')).toEqual(['ACCESS_TOKEN']);
    expect(scanText(f.ctx, 'tiny and clean')).toEqual([]);
    expect(JSON.stringify(scanText(f.ctx, 'prefix=fixture-secret-token'))).not.toContain('fixture-secret-token');
  });
  it('refuses a staged secret and scans binary blobs', () => {
    f.commit();
    f.write('binary', Buffer.from('\0fixture-secret-token\0'));
    f.g('add', 'binary');
    expect(checkSecrets(['commit', '--amend'], f.ctx)).toEqual({ refuse: 'Auth secret match: ACCESS_TOKEN in binary:1' });
  });
  it('names the file and line that hold a match, never the value (2026-11-29)', () => {
    f.commit();
    f.write('clean.md', 'nothing here\n'.repeat(40));
    f.write('leak.md', `${'line\n'.repeat(37)}user=fixture-secret-token\n${'more\n'.repeat(20)}`);
    f.g('add', 'clean.md', 'leak.md');
    const refused = checkSecrets(['commit'], f.ctx)?.refuse;
    expect(refused).toBe('Auth secret match: ACCESS_TOKEN in leak.md:38');
    expect(refused).not.toContain('fixture-secret-token');
  });
  it('names every file and line when a key appears in several places', () => {
    f.commit();
    f.write('a.md', 'fixture-secret-token\n');
    f.write('b.md', 'x\ny\nfixture-secret-token\nz\nfixture-secret-token\n');
    f.g('add', 'a.md', 'b.md');
    expect(checkSecrets(['commit'], f.ctx)?.refuse).toBe('Auth secret match: ACCESS_TOKEN in a.md:1; ACCESS_TOKEN in b.md:3,5');
  });
  it('reloads hashes after rotation and accepts a clean staged diff', () => {
    f.commit(); f.write('file', 'fixture-secret-token'); f.g('add', 'file');
    expect(checkSecrets(['commit'], f.ctx)?.refuse).toContain('ACCESS_TOKEN');
    f.env.GIT_PLUGIN_TEST_SECRETS = JSON.stringify({ ACCESS_TOKEN: 'rotated-fixture-token' });
    expect(checkSecrets(['commit'], f.ctx)).toBeUndefined();
  });
  it('lets a commit remove a secret that is already in history (2026-11-12)', () => {
    f.commit('file', 'line one\nfixture-secret-token\nline three');
    f.write('file', 'line one\n<redacted>\nline three'); f.g('add', 'file');
    expect(checkSecrets(['commit'], f.ctx)).toBeUndefined();
    // Moving the secret elsewhere in the same commit is still refused.
    f.write('other', 'fixture-secret-token'); f.g('add', 'other');
    expect(checkSecrets(['commit'], f.ctx)?.refuse).toBe('Auth secret match: ACCESS_TOKEN in other:1');
  });
  it('lets a push carry a redaction whose only match is the removed line', () => {
    f.commit('file', 'fixture-secret-token');
    f.g('init', '--bare', 'remote.git'); f.g('remote', 'add', 'origin', './remote.git');
    f.g('push', '-q', 'origin', 'main');
    f.commit('file', 'clean now');
    expect(checkSecrets(['push', 'origin', 'main'], f.ctx)).toBeUndefined();
  });
  it('scans an outgoing commit even when a later commit removes the secret', () => {
    f.commit();
    f.g('init', '--bare', 'remote.git'); f.g('remote', 'add', 'origin', './remote.git');
    f.g('push', '-q', 'origin', 'main');
    f.commit('file', 'fixture-secret-token'); f.commit('file', 'clean now');
    expect(checkSecrets(['push', 'origin', 'main'], f.ctx)?.refuse).toMatch(/^Auth secret match: ACCESS_TOKEN in file@[0-9a-f]{8}:1$/);
  });
  it('skips a submodule entry, whose commit is not in this repository, and still scans the rest (2026-11-29)', () => {
    f.commit();
    f.g('init', '--bare', 'remote.git'); f.g('remote', 'add', 'origin', './remote.git');
    f.g('push', '-q', 'origin', 'main');
    f.g('update-index', '--add', '--cacheinfo', `160000,${'ab'.repeat(20)},sub`);
    expect(checkSecrets(['commit'], f.ctx)).toBeUndefined();
    f.g('commit', '-q', '-m', 'add submodule');
    expect(checkSecrets(['push', 'origin', 'main'], f.ctx)).toBeUndefined();
    f.commit('file', 'fixture-secret-token');
    expect(checkSecrets(['push', 'origin', 'main'], f.ctx)?.refuse).toMatch(/^Auth secret match: ACCESS_TOKEN in file@[0-9a-f]{8}:1$/);
  });
  it('fails closed on auth or git errors and ignores help and other commands', () => {
    f.env.GIT_PLUGIN_TEST_SERVICE_FAIL = '1';
    expect(checkSecrets(['commit'], f.ctx)?.refuse).toContain('could not complete');
    expect(checkSecrets(['commit', '-h'], f.ctx)).toBeUndefined();
    expect(checkSecrets(['status'], f.ctx)).toBeUndefined();
  });
  it('names the cause when auth gives no result, without quoting its output', () => {
    f.commit(); f.write('file', 'clean'); f.g('add', 'file');
    f.env.GIT_PLUGIN_TEST_AUTH_INACTIVE = '1';
    expect(checkSecrets(['commit'], f.ctx)?.refuse).toBe('Secret firewall could not complete: the auth plugin is turned off for this repository; run total-recall plugin on auth. Check auth store and repository access.');
    delete f.env.GIT_PLUGIN_TEST_AUTH_INACTIVE;
    f.env.GIT_PLUGIN_TEST_SERVICE_FAIL = '1';
    const refused = checkSecrets(['commit'], f.ctx)?.refuse;
    expect(refused).toContain('auth secret scan exited 1 without a result');
    expect(refused).not.toContain('Fixture service failure');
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
    const code = `import { run } from ${JSON.stringify(cli)}; await run(['node', 'total-recall', 'git', 'commit', '--amend', '--no-edit']);`;
    const result = spawnSync(process.execPath, ['--input-type=module', '-e', code], { cwd: f.cwd, env: f.env, encoding: 'utf8' });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('ACCESS_TOKEN');
    expect(result.stdout + result.stderr).not.toContain('fixture-secret-token');
    expect(f.g('rev-parse', 'HEAD')).toBe(head);
  });
});
