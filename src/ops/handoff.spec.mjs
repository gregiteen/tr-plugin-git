import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { validateBundle } from '@gregiteen/ssss-cli/bundle';
import { parseDocument } from '@gregiteen/ssss-cli/frontmatter';
import { fixture } from '../lib/phase3-spec-support.mjs';
import { operations } from './handoff.mjs';
import { guards } from './commit-memory.mjs';

describe('bundle', () => {
  let f;
  beforeEach(() => { f = fixture(); });
  afterEach(() => f.cleanup());
  it('exports a valid SSSS bundle with a verifiable branch, tracker and related memory', async () => {
    const sha = f.commit('R19 Hand-off\n\nDecision: Export intent');
    await guards[0].after(['commit'], f.ctx, 0);
    f.write('docs/projects/in-progress/ONE/ONE_PROJECT_TRACKER.md', '# Tracker\n- [x] R19\n');
    f.set({ recall: { body: [{ type: 'vault', slug: 'export-intent', body: 'Export intent' }] } });
    expect(await operations.handoff.run(['main', '--out', 'handoff.ucw.json'], f.ctx)).toBe(0);
    const bundle = JSON.parse(fs.readFileSync(path.join(f.cwd, 'handoff.ucw.json'), 'utf8'));
    expect(validateBundle(bundle)).toMatchObject({ valid: true });
    expect(bundle.manifest.file_count).toBe(3);
    const docs = Object.fromEntries(bundle.files.map(file => [file.path, parseDocument(file.content)]));
    expect(docs['tracker.md'].body).toContain('[x] R19');
    expect(docs['memory.md'].body).toContain('export-intent');
    expect(docs['memory.md'].body).toContain(sha);
    const pack = path.join(f.tmp, 'unpacked.bundle');
    fs.writeFileSync(pack, Buffer.from(docs['branch.md'].body.trim(), 'base64'));
    expect(f.g('bundle', 'verify', pack)).toBeTruthy();
    expect(f.g('bundle', 'list-heads', pack)).toContain(`${sha} refs/heads/main`);
    expect(await operations.handoff.run(['main', '--out', 'handoff.ucw.json'], f.ctx)).toBe(1);
  });
  it('rejects an absent branch, absent tracker and failed memory retrieval without output', async () => {
    f.commit();
    expect(await operations.handoff.run(['missing'], f.ctx)).toBe(1);
    expect(await operations.handoff.run(['main'], f.ctx)).toBe(1);
    f.write('docs/projects/in-progress/ONE/ONE_PROJECT_TRACKER.md', '# Tracker');
    f.set({ recall: { status: 1 } });
    expect(await operations.handoff.run(['main'], f.ctx)).toBe(1);
    expect(fs.existsSync(path.join(f.cwd, 'main.ucw.json'))).toBe(false);
  });
  it('uses the tracker from the requested branch and preserves native bundle verbs', async () => {
    f.commit();
    const tracker = 'docs/projects/in-progress/ONE/ONE_PROJECT_TRACKER.md';
    f.write(tracker, '# Branch tracker\n'); f.g('add', tracker); f.g('commit', '-qm', 'Tracker');
    f.g('branch', 'handoff'); f.write(tracker, '# Current tracker\n');
    f.set({ recall: { body: [] } });
    expect(await operations.handoff.run(['handoff'], f.ctx)).toBe(0);
    const bundle = JSON.parse(fs.readFileSync(path.join(f.cwd, 'handoff.ucw.json'), 'utf8'));
    expect(parseDocument(bundle.files.find(row => row.path === 'tracker.md').content).body).toContain('# Branch tracker');
    const native = { ...f.ctx, git: () => ({ status: 7, stdout: '', stderr: '' }) };
    expect(await operations.handoff.run(['verify', 'absent.bundle'], native)).toBe(7);
  });
});
