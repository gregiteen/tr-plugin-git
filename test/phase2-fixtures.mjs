import { spawnSync } from 'node:child_process';
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export function fixture() {
  const cwd = realpathSync(mkdtempSync(path.join(os.tmpdir(), 'git-phase2-')));
  const env = { ...process.env, GIT_AUTHOR_NAME: 'Test Author', GIT_AUTHOR_EMAIL: 'author@example.com',
    GIT_COMMITTER_NAME: 'Test Committer', GIT_COMMITTER_EMAIL: 'committer@example.com',
    GIT_CONFIG_GLOBAL: os.devNull, GIT_CONFIG_NOSYSTEM: '1', GIT_TERMINAL_PROMPT: '0' };
  const ctx = { cwd, env, json: true, git: (args, options = {}) => spawnSync('git', args, { cwd, env, encoding: 'utf8', ...options }) };
  const g = (...args) => {
    const result = ctx.git(args);
    if (result.status !== 0) throw new Error(`Fixture git ${args[0]} failed: ${result.stderr}`);
    return result.stdout;
  };
  g('init', '-q', '-b', 'main');
  g('config', 'user.name', 'Test Author');
  g('config', 'user.email', 'author@example.com');
  g('config', 'commit.gpgsign', 'false');
  const write = (file, body) => writeFileSync(path.join(cwd, file), body);
  const commit = (file = 'file', body = 'initial\n') => { write(file, body); g('add', '--', file); g('commit', '-qm', 'Fixture commit'); return g('rev-parse', 'HEAD').trim(); };
  return { cwd, ctx, env, g, write, commit, cleanup: () => rmSync(cwd, { recursive: true, force: true }) };
}
