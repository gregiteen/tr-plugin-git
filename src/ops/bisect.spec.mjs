import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fixture } from '../lib/phase3-spec-support.mjs';
import { operations } from './bisect.mjs';

describe('bisect-agent', () => {
  let f;
  beforeEach(() => { f = fixture(); });
  afterEach(() => f.cleanup());
  it('finds the first bad commit with the gate and restores the original checkout', async () => {
    const good = f.commit('good', 'gate.txt', 'good\n');
    f.commit('still good', 'gate.txt', 'good again\n');
    const bad = f.commit('regression', 'gate.txt', 'bad\n');
    const end = f.commit('later', 'gate.txt', 'bad still\n');
    f.set({ gateFile: path.join(f.cwd, 'gate.txt') });
    expect(await operations['bisect-agent'].run([good, end], f.ctx)).toBe(0);
    expect(f.result().firstBad).toBe(bad);
    expect(f.g('rev-parse', 'HEAD').trim()).toBe(end);
    expect(f.g('branch', '--show-current').trim()).toBe('main');
    expect(f.readCalls().filter(row => row[0] === 'code-quality').length).toBeGreaterThan(1);
  }, 30000);
  it('refuses dirty trees and invalid gate output before starting', async () => {
    const good = f.commit(); const bad = f.commit('bad', 'a.txt', 'bad\n');
    f.set({ 'code-quality check': { body: 'not json', status: 1 } });
    expect(await operations['bisect-agent'].run([good, bad], f.ctx)).toBe(1);
    expect(f.g('branch', '--show-current').trim()).toBe('main');
    f.write('dirty.txt', 'keep');
    expect(await operations['bisect-agent'].run([good, bad], f.ctx)).toBe(1);
    expect(fs.readFileSync(path.join(f.cwd, 'dirty.txt'), 'utf8')).toBe('keep');
  });
  it('restores HEAD after a runner failure', async () => {
    const good = f.commit(); f.commit('mid', 'a.txt', 'middle\n'); const bad = f.commit('bad', 'a.txt', 'last\n');
    const ctx = { ...f.ctx, git(args, opts) { return args[0] === 'bisect' && args[1] === 'run' ? { status: 128, stdout: '', stderr: '' } : f.git(args, opts); } };
    f.set({ 'code-quality check': { body: { ok: true } } });
    expect(await operations['bisect-agent'].run([good, bad], ctx)).toBe(1);
    expect(f.g('branch', '--show-current').trim()).toBe('main');
  });
  it('leaves an existing bisect session intact', async () => {
    const good = f.commit(); f.commit('mid', 'a.txt', 'mid\n'); const bad = f.commit('bad', 'a.txt', 'bad\n');
    f.g('bisect', 'start', bad, good);
    const current = f.g('rev-parse', 'HEAD').trim();
    expect(await operations['bisect-agent'].run([good, bad], f.ctx)).toBe(1);
    expect(f.g('rev-parse', 'HEAD').trim()).toBe(current);
    f.g('bisect', 'reset');
  });
});
