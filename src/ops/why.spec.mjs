import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fixture } from '../lib/phase3-spec-support.mjs';
import { guards } from './commit-memory.mjs';
import { operations } from './why.mjs';

describe('why', () => {
  let f;
  beforeEach(() => { f = fixture(); });
  afterEach(() => f.cleanup());
  it('joins blame with commit-time context and ignores later worktree edits', async () => {
    const sha = f.commit('R13 Explain\n\nDecision: Preserve history\nRules: history-rule');
    await guards[0].after(['commit'], f.ctx, 0);
    f.write('a.txt', 'uncommitted\n');
    expect(await operations.why.run(['a.txt:1'], f.ctx)).toBe(0);
    expect(f.result()).toMatchObject({ sha, session: 'session-one', trackerItems: ['R13'], decisions: ['Preserve history'], rules: ['history-rule'], reason: null });
  });
  it('uses trailers without a record and handles paths with colons and spaces', async () => {
    f.commit('R13 Legacy\n\nAgent-Session: old\nDecision: Keep it\nRules: old-rule', 'a: file.txt');
    delete f.env.TR_PLUGIN_STATE_DIR;
    expect(await operations.why.run(['a: file.txt:2'], f.ctx)).toBe(0);
    expect(f.result()).toMatchObject({ session: 'old', recorded: null, rules: ['old-rule'] });
    expect(await operations.why.run(['a: file.txt:0'], f.ctx)).toBe(1);
    expect(await operations.why.run(['missing:1'], f.ctx)).toBe(1);
  });
});
