import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fixture } from '../../test/phase2-fixtures.mjs';
import { checkRules, machineEmail, githubRepository } from './rules.mjs';
import { spawnSync } from 'node:child_process';
// Commit through the real CLI: the registry runs every guard, then the plugin's checked commit.
const CLI = new URL('../../cli.mjs', import.meta.url).href;
const viaCli = (f, args) => spawnSync(process.execPath, ['--input-type=module', '-e',
  `import(${JSON.stringify(CLI)}).then(m => m.run(['node', 'total-recall', 'git', ...${JSON.stringify(args)}])).then(() => process.exit(process.exitCode ?? 0))`],
  { cwd: f.cwd, env: f.env, encoding: 'utf8' });

describe('repository rules', () => {
  let f;
  beforeEach(() => { f = fixture(); f.commit(); vi.spyOn(console, 'log').mockImplementation(() => {}); vi.spyOn(console, 'error').mockImplementation(() => {}); });
  afterEach(() => { f.cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
  it('rejects workflow files and accepts their removal', async () => {
    mkdirSync(path.join(f.cwd, '.github', 'workflows'), { recursive: true });
    f.write('.github/workflows/check.yml', 'name: prohibited'); f.g('add', '.github');
    expect((await checkRules(['commit'], f.ctx)).refuse).toContain('Workflow');
    f.g('commit', '-qm', 'fixture workflow'); f.g('rm', '.github/workflows/check.yml');
    expect(await checkRules(['commit'], f.ctx)).toBeUndefined();
  });
  it('blocks project records only in public repositories and uses a verified cache on outage', async () => {
    f.g('remote', 'add', 'origin', 'https://github.com/fixture/repo.git');
    mkdirSync(path.join(f.cwd, 'docs', 'projects'), { recursive: true });
    f.write('docs/projects/tracker.md', 'internal'); f.g('add', 'docs');
    f.env.GIT_PLUGIN_TEST_SECRETS = JSON.stringify({github_token:'fixture-token'});
    const api = vi.fn(async () => ({ok:true, json: async () => ({full_name:'fixture/repo',visibility:'public'})}));
    vi.stubGlobal('fetch', api);
    expect((await checkRules(['commit'], f.ctx)).refuse).toContain('public repository');
    f.env.GIT_PLUGIN_TEST_SERVICE_FAIL = '1';
    expect((await checkRules(['commit'], f.ctx)).refuse).toContain('public repository');
    delete f.env.GIT_PLUGIN_TEST_SERVICE_FAIL;
    api.mockImplementation(async () => ({ok:true, json: async () => ({full_name:'fixture/repo',visibility:'private'})}));
    expect(await checkRules(['commit'], f.ctx)).toBeUndefined();
    expect(api).toHaveBeenCalledWith('https://api.github.com/repos/fixture/repo', expect.objectContaining({redirect:'error',headers:expect.objectContaining({Authorization:'Bearer fixture-token'})}));
    f.env.GIT_PLUGIN_TEST_SERVICE_FAIL = '1';
    expect((await checkRules(['commit'], f.ctx)).refuse).toContain('Cannot verify');
  });
  it('rejects arbitrary hosts and credential-bearing URLs without calling Auth or the API', async () => {
    expect(githubRepository('git@github.com:fixture/repo.git')).toEqual({owner:'fixture',name:'repo'});
    expect(githubRepository('https://github.com.evil.test/fixture/repo')).toBeNull();
    expect(githubRepository('https://token@github.com/fixture/repo')).toBeNull();
    expect(githubRepository('https://github.com/fixture/../repo')).toBeNull();
    f.g('remote', 'add', 'origin', 'https://example.invalid/repo.git');
    mkdirSync(path.join(f.cwd, 'docs', 'projects'), { recursive: true });
    f.write('docs/projects/a', 'internal'); f.g('add', 'docs');
    const api = vi.fn(); vi.stubGlobal('fetch', api);
    expect((await checkRules(['commit'], f.ctx)).refuse).toContain('Cannot verify');
    expect(api).not.toHaveBeenCalled();
  });
  it('checks the actual push destination rather than a private origin', async () => {
    f.g('remote','add','origin','https://github.com/fixture/repo.git');
    mkdirSync(path.join(f.cwd,'docs','projects'),{recursive:true});
    f.write('docs/projects/a','internal'); f.g('add','docs'); f.g('commit','-qm','private docs');
    const head = f.g('rev-parse','HEAD').trim();
    const native = f.ctx.git;
    f.ctx.git = (args, options) => {
      if (args[0] === 'push') return {status:0,stdout:'To https://github.com/fixture/public.git\n*\trefs/heads/main:refs/heads/main\t[new branch]\n'};
      if (args[0] === 'ls-remote') return {status:0,stdout:''};
      return native(args,options);
    };
    f.env.GIT_PLUGIN_TEST_SECRETS = JSON.stringify({github_token:'fixture-token'});
    const api = vi.fn(async () => ({ok:true,json:async()=>({full_name:'fixture/public',visibility:'public'})}));
    vi.stubGlobal('fetch',api);
    expect((await checkRules(['push','other','main'],f.ctx)).refuse).toContain('public repository');
    expect(api.mock.calls[0][0]).toBe('https://api.github.com/repos/fixture/public');
    expect(f.g('rev-parse','HEAD').trim()).toBe(head);
  });
  it('refuses unknown visibility without a cache', async () => {
    f.g('remote', 'add', 'origin', 'https://github.com/fixture/repo.git');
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
  it('checks only what the push sends: another local branch with a machine identity does not block it', async () => {
    f.g('init', '--bare', 'remote.git'); f.g('remote', 'add', 'origin', './remote.git');
    f.commit('file', 'base'); f.g('push', '-q', '-u', 'origin', 'HEAD');
    const main = f.g('rev-parse', '--abbrev-ref', 'HEAD').trim();
    f.g('checkout', '-q', '-b', 'old-work');
    f.env.GIT_AUTHOR_EMAIL = 'person@host.local'; f.env.GIT_COMMITTER_EMAIL = 'person@host.local';
    f.commit('file', 'machine identity on another branch');
    f.env.GIT_AUTHOR_EMAIL = 'person@example.com'; f.env.GIT_COMMITTER_EMAIL = 'person@example.com';
    f.g('checkout', '-q', main);
    f.commit('file', 'good work');
    expect(await checkRules(['push'], f.ctx)).toBeUndefined();
    expect((await checkRules(['push', 'origin', 'old-work'], f.ctx)).refuse).toContain('machine-derived');
  });
  it('checks workflow files on the pushed tip only: history that a later commit deleted them from is allowed', async () => {
    f.g('init', '--bare', 'remote.git'); f.g('remote', 'add', 'origin', './remote.git');
    f.commit('file', 'base'); f.g('push', '-q', '-u', 'origin', 'HEAD');
    mkdirSync(path.join(f.cwd, '.github', 'workflows'), { recursive: true });
    f.write('.github/workflows/ci.yml', 'name: upstream'); f.g('add', '.github'); f.g('commit', '-qm', 'upstream ships a workflow');
    // A tip that still holds the workflow is refused.
    expect((await checkRules(['push'], f.ctx)).refuse).toContain('Workflow');
    f.g('rm', '-q', '.github/workflows/ci.yml'); f.g('commit', '-qm', 'merge deletes it');
    // The workflow is only in history now: GitHub cannot run it, so the push is allowed.
    expect(await checkRules(['push'], f.ctx)).toBeUndefined();
    // An already-sent commit that holds a workflow, pushed as a new ref, is still refused.
    const withWorkflow = f.g('rev-parse', 'HEAD~1').trim();
    f.g('push', '-q', 'origin', 'HEAD');
    expect((await checkRules(['push', 'origin', `${withWorkflow}:refs/heads/old`], f.ctx)).refuse).toContain('Workflow');
  });
  it('allows project records in a repository with no remote, where nothing can be published', async () => {
    mkdirSync(path.join(f.cwd, 'docs', 'projects'), { recursive: true });
    f.write('docs/projects/P_AUDIT.md', '# audit'); f.g('add', 'docs');
    expect(await checkRules(['commit', '-m', 'plan'], f.ctx)).toBeUndefined();
  });
  it('checks the checked commit path after staging and does not commit a secret', async () => {
    f.env.GIT_PLUGIN_TEST_SECRETS = JSON.stringify({ KEY: 'test-secret-value' });
    f.write('file', 'test-secret-value');
    const head = f.g('rev-parse', 'HEAD');
    const r = viaCli(f, ['commit', '--all', '-m', 'refuse']);
    expect(r.status).toBe(1);
    expect(f.g('rev-parse', 'HEAD')).toBe(head);
    expect(r.stdout + r.stderr).not.toContain('test-secret-value');
  });
  it('checks native amend flags and leaves the real index unchanged on refusal', async () => {
    f.env.GIT_PLUGIN_TEST_SECRETS = JSON.stringify({ KEY: 'test-secret-value' });
    f.write('file', 'test-secret-value');
    const tree = f.g('write-tree');
    expect(viaCli(f, ['commit', '--amend', '--all', '--no-edit']).status).toBe(1);
    expect(f.g('write-tree')).toBe(tree);
  });
  it('checks every staged path when a commit names only some paths', async () => {
    f.env.GIT_PLUGIN_TEST_SECRETS = JSON.stringify({ KEY: 'test-secret-value' });
    f.write('safe', 'first'); f.g('add', 'safe'); f.g('commit', '-qm', 'track safe');
    f.write('hidden', 'test-secret-value'); f.g('add', 'hidden');
    f.write('safe', 'safe content');
    // git's `commit <paths>` commits only the named paths, so the staged secret stays out and the commit is allowed.
    const r = viaCli(f, ['commit', '-m', 'safe message', 'safe']);
    expect(r.status).toBe(0);
    expect(f.g('show', '--name-only', '--format=', 'HEAD').trim()).toBe('safe');
    expect(r.stdout + r.stderr).not.toContain('test-secret-value');
  });
});
