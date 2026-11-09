import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fixture } from '../lib/phase3-spec-support.mjs';
import { ledger } from '../lib/context.mjs';
import { guards } from './commit-memory.mjs';

describe('commit-memory', () => {
  let f;
  beforeEach(() => { f = fixture(); });
  afterEach(() => f.cleanup());
  it('records successful commits through the native SSSS store and remembers only decisions', async () => {
    const sha = f.commit('R16 GS-C01 Save intent\n\nDecision: Keep the native ledger\nRules: explicit-approval\nAgent-Session: trailer-session');
    await guards[0].after(['commit', '--amend'], f.ctx, 0);
    const rows = (await ledger(f.ctx)).read([]);
    expect(rows[0]).toMatchObject({ sha, type: 'git.commit_context', session: 'session-one', trackerItems: ['R16', 'GS-C01'], files: ['a.txt'], decisions: ['Keep the native ledger'], rules: ['explicit-approval'] });
    expect(rows[1]).toMatchObject({ memory: 'recorded', openwiki: { status: 'requested' } });
    expect(f.readCalls().find(row => row[0] === 'remember')).toContain('--project');
    await guards[0].after(['commit'], f.ctx, 0);
    expect((await ledger(f.ctx)).read([])).toHaveLength(2);
  });
  it('ignores failed commits and records skipped optional services', async () => {
    f.commit('R16 Routine update');
    f.set({ openwiki: { status: 1 } });
    await guards[0].after(['commit'], f.ctx, 1);
    await guards[0].after(['status'], f.ctx, 0);
    await guards[0].after(['commit', '--dry-run'], f.ctx, 0);
    expect(f.readCalls()).toEqual([]);
    await guards[0].after(['commit'], f.ctx, 0);
    expect(f.readCalls().some(row => row[0] === 'remember')).toBe(false);
    expect((await ledger(f.ctx)).read([])[1]).toMatchObject({ memory: 'skipped: no named decision', openwiki: { status: 'skipped' } });
  });
  it('keeps the commit record when optional memory calls fail and requires a host state path', async () => {
    f.commit('Decision: Use a native store');
    f.set({ remember: { status: 1 }, 'openwiki refresh': { status: 1 } });
    await guards[0].after(['commit'], f.ctx, 0);
    expect((await ledger(f.ctx)).read([])[1]).toMatchObject({ memory: 'failed', openwiki: { status: 'failed' } });
    delete f.env.TR_PLUGIN_STATE_DIR;
    await expect(guards[0].after(['commit'], f.ctx, 0)).rejects.toThrow('TR_PLUGIN_STATE_DIR');
  });
});
