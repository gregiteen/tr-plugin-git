import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { authGitEnv, guards, HELPER, operations } from './auth.mjs';
import { stateStore } from '../lib/runtime.mjs';
import { fixture, realContext } from '../lib/spec-support.mjs';

const moduleUrl = new URL('./auth.mjs', import.meta.url).href;
describe('auth-store Git credentials', () => {
  let f, ctx, output;
  beforeEach(async () => {
    f = fixture(); ctx = { ...realContext(f), json: true };
    f.env.GIT_PLUGIN_AUTH_REMOTE = 'https://github.com/fixture/private.git';
    const probes = await stateStore(ctx, 'auth-probes.jsonl');
    const native = ctx.git;
    ctx.git = vi.fn((args, options) => {
      if (args[0] !== 'ls-remote') return native(args, options);
      probes.append({ probe: options.env.GIT_PLUGIN_AUTH_PROBE_ID, host: 'github.com', key: 'github_token' });
      return { status: 0, stdout: 'fixture-ref' };
    });
    output = vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => { vi.restoreAllMocks(); f.cleanup(); });
  const helper = (action, input = 'protocol=https\nhost=github.com\n\n', env = {}) => spawnSync(process.execPath,
    ['--input-type=module', '-e', `import { operations } from ${JSON.stringify(moduleUrl)}; process.exitCode = await operations['credential-helper'].run([process.argv[1]], {cwd: process.cwd(), env: process.env});`, action],
    { cwd: f.dir, env: { ...f.env, ...env }, input, encoding: 'utf8' });

  it('writes only the protocol response to get stdout', () => {
    const result = helper('get');
    expect(result.status).toBe(0);
    expect(result.stdout).toBe('username=x-access-token\npassword=fixture-token\nquit=true\n\n');
    expect(result.stderr).toBe('');
    expect(f.calls()).toEqual([['auth', 'secret', 'get', 'github_token', '--json']]);
    expect(fs.existsSync(f.env.TR_PLUGIN_STATE_DIR)).toBe(false);
  });

  it.each(['store', 'erase', 'future-action'])('ignores %s without reading auth or writing state', action => {
    expect(helper(action, 'password=discard-me\n\n')).toMatchObject({ status: 0, stdout: '', stderr: '' });
    expect(f.calls()).toEqual([]);
  });

  it.each(['protocol=https\nhost=unknown.example\n\n', 'protocol=http\nhost=github.com\n\n', 'protocol=https\nhost=constructor\n\n'])('does not disclose a token for an unknown context', input => {
    expect(helper('get', input)).toMatchObject({ status: 0, stdout: '', stderr: '' });
    expect(f.calls()).toEqual([]);
  });

  it('reads only to the first blank line and preserves token equals signs', () => {
    const result = helper('get', 'protocol=https\r\nhost=github.com\r\n\r\nhost=unknown.example\n', { SPEC_TOKEN: 'fixture=with=equals' });
    expect(result.stdout).toContain('password=fixture=with=equals\n');
  });

  it.each([{ SPEC_AUTH_FAIL: '1' }, { SPEC_AUTH_MISSING: '1' }, { SPEC_TOKEN: 'bad\nline' }, { SPEC_TOKEN: 'bad\rline' }])('fails closed without forwarding service output', env => {
    const result = helper('get', undefined, env);
    expect(result.status).toBe(1);
    expect(result.stdout).toBe('quit=true\n\n');
    expect(result.stderr).toBe('Git credential is unavailable from the auth store\n');
    expect(result.stderr).not.toContain('fixture-sensitive-diagnostic');
  });

  it('saves host maps through SSSS and uses them in another process', async () => {
    expect(await operations.auth.run(['map', 'gitlab.example:8443', 'GITLAB_TOKEN'], ctx)).toBe(0);
    expect((await stateStore(ctx, 'auth.json')).read(null)).toEqual({ hosts: { 'gitlab.example:8443': 'GITLAB_TOKEN' } });
    expect(helper('get', 'protocol=https\nhost=gitlab.example:8443\n\n').status).toBe(0);
    expect(f.calls().at(-1)).toEqual(['auth', 'secret', 'get', 'GITLAB_TOKEN', '--json']);
  });

  it('appends helper config without changing existing config or retaining environment changes', async () => {
    Object.assign(f.env, { GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'color.ui', GIT_CONFIG_VALUE_0: 'never' });
    const before = { ...f.env };
    const next = await authGitEnv(ctx);
    expect(next).toMatchObject({ GIT_CONFIG_COUNT: '3', GIT_CONFIG_KEY_0: 'color.ui',
      GIT_CONFIG_KEY_1: 'credential.https://github.com.helper', GIT_CONFIG_VALUE_1: '', GIT_CONFIG_VALUE_2: HELPER });
    expect(f.env).toEqual(before);
    await guards[0].before(['fetch'], ctx);
    expect(f.env.GIT_CONFIG_COUNT).toBe('3');
    guards[0].after(['fetch'], { ...ctx });
    expect(f.env).toEqual(before);
  });

  it('reports key metadata and a live remote read without retrieving or showing the secret', async () => {
    expect(await operations.auth.run(['status'], ctx)).toBe(0);
    const report = JSON.parse(output.mock.calls.at(-1)[0]);
    expect(report).toMatchObject({ key: 'github_token', key_present: true, remote_read: true, helper_wired: false });
    expect(ctx.git).toHaveBeenCalledWith(['ls-remote', '--', 'https://github.com/fixture/private.git'], expect.objectContaining({ env: expect.objectContaining({ GIT_TERMINAL_PROMPT: '0', GIT_CONFIG_VALUE_1: HELPER }) }));
    expect(f.calls().every(args => args[2] !== 'get')).toBe(true);
    expect(JSON.stringify(output.mock.calls)).not.toContain('fixture-token');
  });

  it('does not forward a token from a failed live read or a remote URL', async () => {
    const native = ctx.git;
    ctx.git = (args, options) => args[0] === 'ls-remote' ? { status: 128, stderr: 'fixture-token' } : native(args, options);
    expect(await operations.auth.run(['status'], ctx)).toBe(1);
    f.env.GIT_PLUGIN_AUTH_REMOTE = 'https://user:fixture-token@github.com/private.git';
    expect(await operations.auth.run(['status'], ctx)).toBe(1);
    expect(JSON.stringify(output.mock.calls)).not.toContain('fixture-token');
  });

  it('does not treat an anonymous remote read as verified sign-in or remove plaintext', async () => {
    const native = ctx.git;
    ctx.git = (args, options) => args[0] === 'ls-remote' ? { status: 0, stdout: 'public-ref' } : native(args, options);
    expect(await operations.auth.run(['status'], ctx)).toBe(1);
    expect(JSON.parse(output.mock.calls.at(-1)[0])).toMatchObject({ remote_read: true, credential_used: false, verified: false });
    const file = path.join(f.dir, '.git-credentials'); fs.writeFileSync(file, 'keep');
    expect(await operations.auth.run(['setup'], ctx)).toBe(1);
    expect(fs.readFileSync(file, 'utf8')).toBe('keep');
  });

  it('records secret-free proof when Git requests a credential during a live check', async () => {
    const result = helper('get', undefined, { GIT_PLUGIN_AUTH_PROBE_ID: 'fixture-probe' });
    expect(result.status).toBe(0);
    const proofs = (await stateStore(ctx, 'auth-probes.jsonl')).read([]);
    expect(proofs).toEqual([expect.objectContaining({ probe: 'fixture-probe', host: 'github.com', key: 'github_token' })]);
    expect(JSON.stringify(proofs)).not.toContain('fixture-token');
  });

  it('sets exactly the helper pair, verifies the remote, then removes plaintext and gh helpers', async () => {
    const file = path.join(f.dir, '.git-credentials');
    fs.writeFileSync(file, 'fixture-only');
    ctx.git(['config', '--global', '--add', 'credential.helper', 'osxkeychain']);
    ctx.git(['config', '--global', '--add', 'credential.helper', '!gh auth git-credential']);
    ctx.git(['config', '--global', '--add', 'credential.https://gist.github.com.helper', '!gh auth git-credential']);
    expect(await operations.auth.run(['setup'], ctx)).toBe(0);
    expect(ctx.git(['config', '--global', '--get-all', 'credential.https://github.com.helper']).stdout).toBe(`\n${HELPER}\n`);
    expect(ctx.git(['config', '--global', '--get-all', 'credential.helper']).stdout).toBe('osxkeychain\n');
    expect(ctx.git(['config', '--global', '--get-all', 'credential.https://gist.github.com.helper']).status).toBe(1);
    expect(fs.existsSync(file)).toBe(false);
    expect(ctx.git.mock.calls.findIndex(([args]) => args[0] === 'ls-remote')).toBeGreaterThan(ctx.git.mock.calls.findIndex(([args]) => args.includes('--replace-all')));
  });

  it('keeps plaintext and restores previous global helpers if verification fails', async () => {
    const file = path.join(f.dir, '.git-credentials'); fs.writeFileSync(file, 'keep');
    ctx.git(['config', '--global', '--add', 'credential.https://github.com.helper', '!gh auth git-credential']);
    const native = ctx.git;
    ctx.git = (args, options) => args[0] === 'ls-remote' ? { status: 128 } : native(args, options);
    expect(await operations.auth.run(['setup'], ctx)).toBe(1);
    expect(fs.readFileSync(file, 'utf8')).toBe('keep');
    expect(ctx.git(['config', '--global', '--get-all', 'credential.https://github.com.helper']).stdout).toBe('!gh auth git-credential\n');
  });

  it('rejects malformed map input and an absent host state directory', async () => {
    expect(await operations.auth.run(['map', 'host/path', 'KEY'], ctx)).toBe(1);
    expect(await operations.auth.run(['map', 'host.example', 'key\nvalue'], ctx)).toBe(1);
    delete f.env.TR_PLUGIN_STATE_DIR;
    expect(await operations.auth.run(['map', 'host.example', 'KEY'], ctx)).toBe(1);
  });
});
