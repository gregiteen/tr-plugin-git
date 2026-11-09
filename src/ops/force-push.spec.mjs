import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fixture } from '../../test/phase2-fixtures.mjs';
import { guardPush } from './force-push.mjs';
import { stateStore } from './_support.mjs';

describe('force push guard', () => {
  let f;
  beforeEach(() => { f = fixture(); f.commit(); });
  afterEach(() => f.cleanup());
  it('replaces long, short, combined and refspec forces with leases', async () => {
    for (const flags of [['--force'], ['-f'], ['-vf'], ['+main:main']]) {
      const result = await guardPush(['push', 'origin', ...flags], f.ctx);
      expect(result.args).toContain('--force-with-lease');
      expect(result.args).not.toContain('--force');
      expect(result.args).not.toContain('-f');
      expect(result.args).not.toContain('+main:main');
    }
    expect((await guardPush(['push', '--force-with-lease=main:abc', '-f'], f.ctx)).args).toEqual(['push', '--force-with-lease=main:abc']);
  });
  it('requires a reason for both deletion forms and writes it through SSSS', async () => {
    for (const tail of [['--delete', 'origin', 'topic'], ['origin', ':topic']]) {
      expect((await guardPush(['push', ...tail], f.ctx)).refuse).toContain('--reason');
      const result = await guardPush(['push', ...tail, '--reason', 'Remove merged topic'], f.ctx);
      expect(result.args).toEqual(['push', ...tail]);
    }
    const events = (await stateStore(f.ctx)).read([]);
    expect(events).toHaveLength(2);
    expect(events[0]).toMatchObject({ type: 'git.remote_delete', reason: 'Remove merged topic' });
  });
  it('refuses an empty reason, mirror and an unavailable state store', async () => {
    expect((await guardPush(['push', 'origin', ':x', '--reason= '], f.ctx)).refuse).toContain('--reason');
    expect((await guardPush(['push', '--mirror'], f.ctx)).refuse).toContain('--mirror');
    delete f.env.TR_PLUGIN_STATE_DIR;
    expect((await guardPush(['push', '--delete', 'origin', 'x', '--reason=done'], f.ctx)).refuse).toContain('Cannot record');
  });
  it('does not change help or non-push commands', async () => {
    expect(await guardPush(['push', '-h'], f.ctx)).toBeUndefined();
    expect(await guardPush(['fetch', '--force'], f.ctx)).toBeUndefined();
  });
  it('preserves push-option values and detects combined deletion flags', async () => {
    expect((await guardPush(['push', '-o', '+:option', '--push-option', '-force'], f.ctx)).args).toEqual(['push', '-o', '+:option', '--push-option', '-force']);
    expect((await guardPush(['push', '-vd', 'origin', 'topic'], f.ctx)).refuse).toContain('--reason');
    expect((await guardPush(['push', '+remote', 'main'], f.ctx)).args).toEqual(['push', '+remote', 'main']);
  });
  it('rejects a real stale lease after the remote branch changes', async () => {
    const initial = f.g('rev-parse', 'HEAD').trim();
    f.g('init', '--bare', 'remote.git'); f.g('remote', 'add', 'origin', './remote.git'); f.g('push', '-qu', 'origin', 'main');
    f.commit('file', 'local change');
    const local = f.g('rev-parse', 'HEAD').trim();
    f.g('checkout', '-qb', 'other', initial); f.commit('other-file', 'remote change');
    const changed = f.g('rev-parse', 'HEAD').trim();
    // Copy the changed object into the bare remote before changing its ref.
    f.g('push', '-q', 'origin', 'other');
    f.g('-C', 'remote.git', 'update-ref', 'refs/heads/main', changed);
    f.g('checkout', '-q', 'main');
    const rewritten = await guardPush(['push', '--force', 'origin', 'main'], f.ctx);
    expect(f.ctx.git(rewritten.args).status).not.toBe(0);
    expect(f.g('-C', 'remote.git', 'rev-parse', 'main').trim()).toBe(changed);
    expect(f.g('rev-parse', 'main').trim()).toBe(local);
  });
});
