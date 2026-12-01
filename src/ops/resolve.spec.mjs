import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fixture } from '../lib/phase3-spec-support.mjs';
import { operations } from './resolve.mjs';

describe('resolve', () => {
  let f;
  beforeEach(() => {
    f = fixture(); f.commit(); f.g('checkout', '-qb', 'side');
    f.commit('R18 Their intent\n\nDecision: Use theirs', 'a.txt', 'theirs\n');
    f.g('checkout', '-q', 'main');
    f.commit('R18 Our intent', 'a.txt', 'ours\n');
    expect(f.git(['merge', 'side']).status).not.toBe(0);
    f.set({ 'decision run': { body: { ok: true, act: true, answers: { resolution: { choice: 'theirs', confidence: 0.95, act: true } } } } });
  });
  afterEach(() => f.cleanup());
  it('uses both intents and leaves a preview unchanged until --apply', async () => {
    const before = fs.readFileSync(path.join(f.cwd, 'a.txt'), 'utf8');
    expect(await operations.resolve.run([], f.ctx)).toBe(0);
    expect(f.result()).toMatchObject({ applied: false, proposals: [{ file: 'a.txt', choice: 'theirs', content: 'theirs\n' }] });
    expect(fs.readFileSync(path.join(f.cwd, 'a.txt'), 'utf8')).toBe(before);
    const request = f.readCalls()[0];
    expect(request).not.toContain('--model');
    expect(request).not.toContain('--provider');
    const state = JSON.parse(request[request.indexOf('--state') + 1]);
    expect(state.intents.ours.message).toContain('Our intent');
    expect(state.intents.theirs.decisions).toContain('Use theirs');
    expect(await operations.resolve.run(['--apply'], f.ctx)).toBe(0);
    expect(fs.readFileSync(path.join(f.cwd, 'a.txt'), 'utf8')).toBe('theirs\n');
    expect(f.g('ls-files', '--unmerged')).toBe('');
  });
  it('does not apply abstained or malformed decisions', async () => {
    f.set({ 'decision run': { status: 4, body: { ok: true, act: false, answers: { resolution: { choice: 'ours', confidence: 1 } } } } });
    expect(await operations.resolve.run([], f.ctx)).toBe(0);
    expect(f.result().proposals[0].choice).toBe('manual');
    expect(await operations.resolve.run(['--apply'], f.ctx)).toBe(1);
    expect(f.g('ls-files', '--unmerged')).not.toBe('');
    f.set({ 'decision run': { body: 'bad json' } });
    expect(await operations.resolve.run(['--apply'], f.ctx)).toBe(1);
  });
  it('explains the missing default profile without forwarding the child error text', async () => {
    const before = f.g('ls-files', '--unmerged');
    f.set({ 'decision run': { status: 2, body: { ok: false, error_code: 'profile_missing', error: 'fixture-secret' } } });
    expect(await operations.resolve.run([], f.ctx)).toBe(1);
    expect(f.result()).toEqual({
      ok: false,
      error: 'Total Recall decision failed: No model configured. Create the decision/default profile with: total-recall ai-models profile set --app decision --use default --provider openrouter --model <model-id>',
    });
    expect(f.g('ls-files', '--unmerged')).toBe(before);
  });
  it('does not relay an unrecognized child failure', async () => {
    f.set({ 'decision run': { status: 2, body: { ok: false, error_code: 'unknown', error: 'fixture-secret' } } });
    expect(await operations.resolve.run([], f.ctx)).toBe(1);
    expect(f.result()).toEqual({ ok: false, error: 'Total Recall decision failed' });
  });
  it('explains the invalid Decision timeout with fixed text and leaves the conflict intact', async () => {
    const target = path.join(f.cwd, 'a.txt');
    const before = fs.readFileSync(target, 'utf8');
    const stages = f.g('ls-files', '--unmerged');
    f.set({ 'decision run': { status: 2, body: { ok: false, error_code: 'timeout_invalid', error: 'fixture-secret' } } });
    expect(await operations.resolve.run([], f.ctx)).toBe(1);
    expect(f.result()).toEqual({ ok: false, error: 'Total Recall decision failed: Invalid decision timeout' });
    expect(fs.readFileSync(target, 'utf8')).toBe(before);
    expect(f.g('ls-files', '--unmerged')).toBe(stages);
  });
  it('refuses a changed file after a decision and preserves the new edit', async () => {
    // The decision stub cannot mutate application state. Inject the concurrent edit
    // at the second content read, after the decision returns.
    const original = fs.readFileSync;
    const target = path.join(f.cwd, 'a.txt');
    let reads = 0;
    const { vi } = await import('vitest');
    vi.spyOn(fs, 'readFileSync').mockImplementation((file, ...rest) => {
      if (file === target && ++reads === 2) fs.writeFileSync(target, 'concurrent edit\n');
      return original(file, ...rest);
    });
    expect(await operations.resolve.run(['--apply'], f.ctx)).toBe(1);
    expect(original(target, 'utf8')).toBe('concurrent edit\n');
  });
});
