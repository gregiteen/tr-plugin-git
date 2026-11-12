import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fixture } from '../lib/phase3-spec-support.mjs';
import { operations } from './group.mjs';

describe('group', () => {
  let f;
  beforeEach(() => { f = fixture(); });
  afterEach(() => f.cleanup());
  const records = rows => {
    const log = path.join(f.tmp, 'changes.jsonl');
    fs.writeFileSync(log, rows.map(row => JSON.stringify({ repository: f.cwd, base: f.g('rev-parse', 'HEAD').trim(), ...row })).join('\n'));
    f.env.GIT_PLUGIN_CHANGE_LOG = log;
  };
  it('returns one fallback group with the reason when session evidence is absent', async () => {
    const head = f.commit(); f.write('a.txt', 'new\n'); f.write('new.txt', 'new');
    f.set({ recall: { body: [] } });
    expect(await operations.group.run([], f.ctx)).toBe(0);
    expect(f.result().groups).toMatchObject([{ session: 'unknown', files: ['a.txt', 'new.txt'], reasons: ['No current session record identifies this change'] }]);
    expect(f.g('rev-parse', 'HEAD').trim()).toBe(head);
  });
  it('creates one commit per session and includes staged and untracked changes', async () => {
    f.commit(); f.write('a.txt', 'session A\n'); f.g('add', 'a.txt'); f.write('b.txt', 'session B\n');
    records([{ file: 'a.txt', session: 'A' }, { file: 'b.txt', session: 'B' }]);
    expect(await operations.group.run(['--apply'], f.ctx)).toBe(0);
    expect(f.g('log', '-2', '--format=%B')).toContain('Agent-Session: A');
    expect(f.g('log', '-2', '--format=%B')).toContain('Agent-Session: B');
    expect(f.g('status', '--porcelain')).toBe('');
  });
  it('splits separate hunks in one file into session commits', async () => {
    f.commit(); f.write('a.txt', 'A\ntwo\nthree\nfour\nB\n');
    records([{ file: 'a.txt', session: 'A', startLine: 1, endLine: 1 }, { file: 'a.txt', session: 'B', startLine: 5, endLine: 5 }]);
    expect(await operations.group.run(['--apply'], f.ctx)).toBe(0);
    expect(f.g('show', 'HEAD~1:a.txt')).toBe('A\ntwo\nthree\nfour\nfive\n');
    expect(f.g('status', '--porcelain')).toBe('');
  });
  it('warns for shared lines and refuses apply without changing HEAD', async () => {
    const head = f.commit(); f.write('a.txt', 'shared\n');
    records([{ file: 'a.txt', session: 'A', startLine: 1, endLine: 2 }, { file: 'a.txt', session: 'B', startLine: 1, endLine: 1 }]);
    expect(await operations.group.run([], f.ctx)).toBe(0);
    expect(f.result().warnings[0]).toContain('touch the same lines');
    expect(await operations.group.run(['--apply'], f.ctx)).toBe(1);
    expect(f.g('rev-parse', 'HEAD').trim()).toBe(head);
  });
  it('rebases later hunk positions after an earlier insertion', async () => {
    f.commit(); f.write('a.txt', 'one\ninserted\ntwo\nthree\nfour\nlast\n');
    records([{ file: 'a.txt', session: 'A', startLine: 2, endLine: 2 }, { file: 'a.txt', session: 'B', startLine: 6, endLine: 6 }]);
    expect(await operations.group.run(['--apply'], f.ctx)).toBe(0);
    expect(f.g('show', 'HEAD~1:a.txt')).toBe('one\ninserted\ntwo\nthree\nfour\nfive\n');
    expect(f.g('status', '--porcelain')).toBe('');
  });
  it('ignores stale and foreign records returned by Total Recall', async () => {
    f.commit(); f.write('a.txt', 'changed\n');
    f.set({ recall: { body: [{ repository: '/foreign', base: f.g('rev-parse', 'HEAD').trim(), file: 'a.txt', session: 'wrong' }, { repository: f.cwd, base: '0'.repeat(40), file: 'a.txt', session: 'old' }] } });
    expect(await operations.group.run([], f.ctx)).toBe(0);
    expect(f.result().groups[0].session).toBe('unknown');
  });
});
