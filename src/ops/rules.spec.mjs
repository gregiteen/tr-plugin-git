import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fixture } from '../../test/phase2-fixtures.mjs';
import { checkRules, machineEmail, checkedCommit } from './rules.mjs';

describe('repository rules', () => {
  let f;
  beforeEach(() => { f = fixture(); f.commit(); vi.spyOn(console, 'log').mockImplementation(() => {}); vi.spyOn(console, 'error').mockImplementation(() => {}); });
  afterEach(() => { f.cleanup(); vi.restoreAllMocks(); });
  it('rejects workflow files and accepts their removal', async () => {
    mkdirSync(path.join(f.cwd, '.github', 'workflows'), { recursive: true });
    f.write('.github/workflows/check.yml', 'name: prohibited'); f.g('add', '.github');
    expect((await checkRules(['commit'], f.ctx)).refuse).toContain('Workflow');
    f.g('commit', '-qm', 'fixture workflow'); f.g('rm', '.github/workflows/check.yml');
    expect(await checkRules(['commit'], f.ctx)).toBeUndefined();
  });
  it('blocks project records only in public repositories and uses a verified cache on outage', async () => {
    mkdirSync(path.join(f.cwd, 'docs', 'projects'), { recursive: true });
    f.write('docs/projects/tracker.md', 'internal'); f.g('add', 'docs');
    f.env.GIT_PLUGIN_TEST_VISIBILITY = 'PUBLIC';
    expect((await checkRules(['commit'], f.ctx)).refuse).toContain('public repository');
    f.env.GIT_PLUGIN_TEST_SERVICE_FAIL = '1';
    expect((await checkRules(['commit'], f.ctx)).refuse).toContain('public repository');
    delete f.env.GIT_PLUGIN_TEST_SERVICE_FAIL;
    f.env.GIT_PLUGIN_TEST_VISIBILITY = 'PRIVATE';
    expect(await checkRules(['commit'], f.ctx)).toBeUndefined();
  });
  it('refuses unknown visibility without a cache', async () => {
    mkdirSync(path.join(f.cwd, 'docs', 'projects'), { recursive: true });
    f.write('docs/projects/a', 'internal'); f.g('add', 'docs');
    f.env.GIT_PLUGIN_TEST_SERVICE_FAIL = '1';
    expect((await checkRules(['commit'], f.ctx)).refuse).toContain('Cannot verify');
  });
  it('checks author overrides, effective environment identity and outgoing history', async () => {
    expect(machineEmail('person@hostname')).toBe(true);
    expect(machineEmail('person@host.local')).toBe(true);
    expect(machineEmail('person@example.com')).toBe(false);
    expect((await checkRules(['commit', '--author=Someone <someone@host.local>'], f.ctx)).refuse).toContain('machine-derived');
    f.env.GIT_AUTHOR_EMAIL = 'person@host.local';
    expect((await checkRules(['commit'], f.ctx)).refuse).toContain('machine-derived');
    f.commit('file', 'bad identity');
    f.env.GIT_AUTHOR_EMAIL = 'person@example.com';
    f.g('init', '--bare', 'remote.git'); f.g('remote', 'add', 'origin', './remote.git');
    expect((await checkRules(['push'], f.ctx)).refuse).toContain('machine-derived');
  });
  it('checks the checked commit path after staging and does not commit a secret', async () => {
    f.env.GIT_PLUGIN_TEST_SECRETS = JSON.stringify({ KEY: 'test-secret-value' });
    f.write('file', 'test-secret-value');
    const head = f.g('rev-parse', 'HEAD');
    expect(await checkedCommit(['--all', '-m', 'refuse'], f.ctx)).toBe(1);
    expect(f.g('rev-parse', 'HEAD')).toBe(head);
    expect(console.log.mock.calls.flat().join('')).not.toContain('test-secret-value');
  });
  it('checks native amend flags and leaves the real index unchanged on refusal', async () => {
    f.env.GIT_PLUGIN_TEST_SECRETS = JSON.stringify({ KEY: 'test-secret-value' });
    f.write('file', 'test-secret-value');
    const tree = f.g('write-tree');
    expect(await checkedCommit(['--amend', '--all', '--no-edit'], f.ctx)).toBe(1);
    expect(f.g('write-tree')).toBe(tree);
  });
  it('checks every staged path in the checked-commit adapter', async () => {
    f.env.GIT_PLUGIN_TEST_SECRETS = JSON.stringify({ KEY: 'test-secret-value' });
    f.write('hidden', 'test-secret-value'); f.g('add', 'hidden');
    f.write('safe', 'safe content');
    expect(await checkedCommit(['-m', 'safe message', 'safe'], f.ctx)).toBe(1);
    expect(JSON.parse(console.log.mock.calls.at(-1)[0]).error).toContain('KEY');
  });
});
