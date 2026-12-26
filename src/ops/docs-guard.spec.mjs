import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fixture } from '../../test/phase2-fixtures.mjs';
import { checkDocs, isProjectDocPath } from './docs-guard.mjs';

const DOC = 'docs/projects/in-progress/APP/APP_AUDIT.md';
const PLAN = 'docs/projects/in-progress/APP/APP_DEVELOPMENT_PLAN.md';

describe('documentation guard', () => {
  let f;
  beforeEach(() => {
    f = fixture();
    mkdirSync(path.join(f.cwd, 'docs', 'projects', 'in-progress', 'APP'), { recursive: true });
    mkdirSync(path.join(f.cwd, 'src'), { recursive: true });
    f.write('README.md', '# app\n');
    f.write(DOC, '# Audit\n');
    f.write(PLAN, '# Plan\n');
    f.g('add', '.');
    f.commit();
  });
  afterEach(() => { f.cleanup(); vi.unstubAllGlobals(); });

  it('identifies Project Manager document paths', () => {
    expect(isProjectDocPath(DOC)).toBe(true);
    expect(isProjectDocPath('docs/projects/planned/X/X_PRD.md')).toBe(true);
    expect(isProjectDocPath('docs/projects/in-progress/X/X_ARCHITECTURE.md')).toBe(true);
    expect(isProjectDocPath('docs/projects/in-progress/X/X_TRACKER.md')).toBe(true);
    expect(isProjectDocPath('docs/projects/in-progress/X/X_PROJECT_TRACKER.md')).toBe(true);
    expect(isProjectDocPath('src/app.mjs')).toBe(false);
    expect(isProjectDocPath('docs/guide.md')).toBe(false);
    expect(isProjectDocPath('docs/projects/in-progress/X/notes.md')).toBe(false);
  });

  it('refuses a code-only commit when the repository has a project doc suite', async () => {
    f.write('src/app.mjs', 'export const x = 1;\n');
    f.g('add', 'src');
    expect((await checkDocs(['commit', '-m', 'code'], f.ctx))?.refuse).toContain('Project documents were not updated');
  });

  it('allows a code-only commit when the repository is public (docs/projects prohibited by rules)', async () => {
    f.g('remote', 'add', 'origin', 'https://github.com/fixture/public-repo.git');
    f.env.GIT_PLUGIN_TEST_SECRETS = JSON.stringify({ github_token: 'fixture-token' });
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ full_name: 'fixture/public-repo', visibility: 'public' }) })));
    f.write('src/app.mjs', 'export const x = 1;\n');
    f.g('add', 'src');
    expect(await checkDocs(['commit', '-m', 'code'], f.ctx)).toBeUndefined();
  });

  it('allows a commit that updates both code and a project document', async () => {
    f.write('src/app.mjs', 'export const x = 1;\n');
    f.write(DOC, '# Audit\nUpdated\n');
    f.g('add', '.');
    expect(await checkDocs(['commit', '-m', 'code and docs'], f.ctx)).toBeUndefined();
  });

  it('allows a commit that changes only project documents', async () => {
    f.write(DOC, '# Audit\nUpdated\n');
    f.g('add', 'docs');
    expect(await checkDocs(['commit', '-m', 'docs'], f.ctx)).toBeUndefined();
  });

  it('does not hold a repository without any project doc suite', async () => {
    const plain = fixture();
    try {
      mkdirSync(path.join(plain.cwd, 'src'), { recursive: true });
      plain.write('src/app.mjs', 'export const x = 1;\n');
      plain.g('add', 'src');
      expect(await checkDocs(['commit', '-m', 'code'], plain.ctx)).toBeUndefined();
    } finally { plain.cleanup(); }
  });

  it('does not run for non-commit commands or help', async () => {
    expect(await checkDocs(['push'], f.ctx)).toBeUndefined();
    expect(await checkDocs(['commit', '-h'], f.ctx)).toBeUndefined();
  });
});
