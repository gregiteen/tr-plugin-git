import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fixture } from '../lib/phase3-spec-support.mjs';
import { operations } from './message.mjs';

describe('message', () => {
  let f;
  beforeEach(() => { f = fixture(); });
  afterEach(() => f.cleanup());
  it('drafts from staged changes, tracker and Action Log with attribution, without committing', async () => {
    const sha = f.commit();
    f.write('a.txt', 'intent\n'); f.g('add', '--', 'a.txt');
    f.write('unstaged.txt', 'leave alone\n');
    f.write('docs/projects/in-progress/ONE/ONE_PROJECT_TRACKER.md', '# Tracker\n- [ ] R1 Unrelated task\n- [x] R15 Draft a message\n\n## Action Log\n- Agent changed a.txt for R15.\n');
    f.write('docs/projects/in-progress/ONE/ONE_DEVELOPMENT_PLAN.md', '# Plan\nR15 intent messages');
    expect(await operations.message.run([], f.ctx)).toBe(0);
    expect(f.result().draft).toContain('R15 Draft a message');
    expect(f.result().draft).toContain('Agent changed a.txt for R15.');
    expect(f.result().draft).toContain('Agent-Session: session-one');
    expect(f.result().draft).toContain('Co-authored-by: Test Agent <agent@example.com>');
    expect(f.result().files).toEqual(['a.txt']);
    expect(f.g('rev-parse', 'HEAD').trim()).toBe(sha);
    expect(f.readCalls()).toEqual([]);
  });
  it('refuses an empty index and reports a missing plan honestly', async () => {
    f.commit();
    expect(await operations.message.run([], f.ctx)).toBe(1);
    f.write('a.txt', 'new\n'); f.g('add', 'a.txt');
    expect(await operations.message.run([], f.ctx)).toBe(0);
    expect(f.result()).toMatchObject({ tracker: null, plan: null, planItems: [] });
    expect(await operations.message.run(['--apply'], f.ctx)).toBe(1);
  });
});
