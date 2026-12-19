import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { collectCli, operations } from './cli-meta.mjs';
import { stateStore } from '../lib/runtime.mjs';
import { fixture } from '../lib/spec-support.mjs';

const tags = ['2.9.0', '2.52.0', '2.53.0', '2.56.0', '2.57.0-rc0']
  .map(v => `abcdef012345\trefs/tags/v${v}`).join('\n') + '\nabcdef\trefs/tags/v99.0.0^{}\n';

describe('Git CLI metadata and updates', () => {
  let f, ctx, log, updated, version;
  beforeEach(() => {
    f = fixture(); updated = path.join(f.dir, 'updated'); version = '2.52.0';
    f.env.PATH = f.bin;
    f.env.SPEC_BREW_PREFIX = f.dir;
    f.env.SPEC_UPDATED_FILE = updated;
    f.writeBin('git', 'process.exitCode = 0;');
    f.writeBin('brew', `
      import fs from 'node:fs';
      const args = process.argv.slice(2);
      fs.appendFileSync(process.env.SPEC_CALLS, JSON.stringify(['brew', ...args]) + '\\n');
      if (args[0] === '--prefix') console.log(process.env.SPEC_BREW_PREFIX);
      else if (process.env.SPEC_INSTALL_FAIL) { console.error('fixture-sensitive-diagnostic'); process.exitCode = 1; }
      else if (!process.env.SPEC_STILL_BEHIND) fs.writeFileSync(process.env.SPEC_UPDATED_FILE, 'done');
    `);
    ctx = { cwd: f.dir, env: f.env, json: true, git: vi.fn(args => {
      if (args[0] === '--version') return { status: 0, stdout: `git version ${fs.existsSync(updated) ? '2.56.0' : version}\n` };
      if (args[0] === 'version') return { status: 0, stdout: 'git version 2.52.0\ncpu: arm64\nsizeof-long: 8\n' };
      if (args[0] === 'ls-remote') return { status: 0, stdout: tags };
      throw new Error(`Unexpected Git call: ${args[0]}`);
    }) };
    log = vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => { vi.restoreAllMocks(); f.cleanup(); });
  const run = (...args) => operations.cli.run(args, ctx);
  const report = () => JSON.parse(log.mock.calls.at(-1)[0]);

  it('collects stable upstream tags, numeric drift, path, source, build and hostname in SSSS', async () => {
    expect(await run()).toBe(0);
    const row = report();
    expect(row).toMatchObject({ version: '2.52.0', latest_upstream: '2.56.0', versions_behind: 2,
      resolved_path: fs.realpathSync(path.join(f.bin, 'git')), install_source: 'brew', hostname: os.hostname(),
      upstream_cached: false, upstream_stale: false,
      release_notes_url: 'https://github.com/git/git/blob/master/Documentation/RelNotes/2.56.0.adoc' });
    expect(row.build_options).toContain('cpu: arm64');
    expect(Date.parse(row.checked_at)).not.toBeNaN();
    const saved = await stateStore(ctx, `cli-${Buffer.from(os.hostname()).toString('hex')}.json`);
    expect(saved.read(null)).toEqual(row);
    expect((await stateStore(ctx, 'cli-events.jsonl')).read([])).toEqual([expect.objectContaining({ type: 'git.cli_checked', version: '2.52.0' })]);
    expect(ctx.git).toHaveBeenCalledWith(['ls-remote', '--tags', '--refs', 'https://github.com/git/git'], expect.any(Object));
  });

  it('uses a 24-hour cache and refreshes expired and future-dated entries', async () => {
    await collectCli(ctx);
    ctx.git.mockClear();
    expect((await collectCli(ctx)).upstream_cached).toBe(true);
    expect(ctx.git.mock.calls.some(([args]) => args[0] === 'ls-remote')).toBe(false);
    for (const checked_at of [new Date(Date.now() - 86400001).toISOString(), new Date(Date.now() + 3600000).toISOString()]) {
      const cache = await stateStore(ctx, 'upstream.json');
      cache.read(null); cache.write({ versions: ['2.1.0'], checked_at });
      expect((await collectCli(ctx)).latest_upstream).toBe('2.56.0');
    }
  });

  it('names an upstream failure and never reports zero drift from stale data', async () => {
    const native = ctx.git;
    ctx.git = (args, options) => args[0] === 'ls-remote' ? { status: 128, stderr: 'fixture-sensitive-diagnostic' } : native(args, options);
    expect(await run()).toBe(1);
    expect(report()).toMatchObject({ latest_upstream: null, versions_behind: null, upstream_stale: true });
    expect(JSON.stringify(log.mock.calls)).not.toContain('fixture-sensitive-diagnostic');
  });

  it('reads every mesh node through the Total Recall CLI and names failed nodes', async () => {
    expect(await run('--all-nodes')).toBe(0);
    expect(report()).toMatchObject({ ok: true, nodes: [{ node: 'alpha', hostname: 'alpha' }, { node: 'beta', hostname: 'beta' }] });
    expect(f.calls()).toContainEqual(['mesh', 'exec', 'alpha', 'total-recall git cli --json']);
    f.env.SPEC_NODE_FAIL = '1';
    expect(await run('--all-nodes')).toBe(1);
    expect(report().nodes[1]).toMatchObject({ node: 'beta', ok: false });
  });

  it('runs brew upgrade and checks the installed version after the command', async () => {
    expect(await run('update', '--scheduled')).toBe(0);
    expect(report()).toMatchObject({ ok: true, updated: true, previous_version: '2.52.0', cli: { version: '2.56.0', versions_behind: 0 } });
    expect(f.calls()).toContainEqual(['brew', 'upgrade', 'git']);
    expect(f.calls().some(args => args[0] === 'alerts')).toBe(false);
  });

  it('does not upgrade an installation that is current', async () => {
    version = '2.56.0';
    expect(await run('update')).toBe(0);
    expect(report()).toMatchObject({ ok: true, updated: false });
    expect(f.calls().some(args => args.includes('upgrade'))).toBe(false);
  });

  it('reports a successful installer that leaves Git behind and raises an alert', async () => {
    f.env.SPEC_STILL_BEHIND = '1';
    expect(await run('update')).toBe(1);
    expect(report().error).toContain('still behind');
    expect(f.calls()).toContainEqual(expect.arrayContaining(['alerts', 'send']));
  });

  it('reports installer failures without forwarding installer diagnostics', async () => {
    f.env.SPEC_INSTALL_FAIL = '1';
    expect(await run('update', '--scheduled')).toBe(1);
    expect(report().error).toContain('installer failed');
    expect(JSON.stringify(log.mock.calls)).not.toContain('fixture-sensitive-diagnostic');
    expect(f.calls().some(args => args[0] === 'alerts')).toBe(false);
  });

  it('uses apt only for the package that owns the resolved executable', async () => {
    f.writeBin('brew', 'process.exitCode = 1;');
    f.writeBin('dpkg-query', 'console.log("git: " + process.argv.at(-1));');
    f.writeBin('apt-get', `import fs from 'node:fs'; fs.appendFileSync(process.env.SPEC_CALLS, JSON.stringify(['apt-get', ...process.argv.slice(2)]) + '\\n'); fs.writeFileSync(process.env.SPEC_UPDATED_FILE, 'done');`);
    expect(await run('update')).toBe(0);
    expect(report().cli.install_source).toBe('apt');
    expect(f.calls()).toContainEqual(['apt-get', 'install', '--only-upgrade', '-y', 'git']);
  });

  it('reports an unsupported source without running an updater', async () => {
    f.writeBin('brew', 'process.exitCode = 1;');
    expect(await run('update')).toBe(1);
    expect(report().error).toContain('no supported updater');
  });

  it('scheduled update skips an unmanaged source without failing and keeps the actionable report', async () => {
    f.writeBin('brew', 'process.exitCode = 1;');
    expect(await run('update', '--scheduled')).toBe(0);
    expect(report()).toMatchObject({ ok: true, updated: false, skipped: 'unsupported-install-source', cli: { install_source: 'other', versions_behind: 2 } });
    expect(f.calls().some(args => args[0] === 'alerts')).toBe(false);
  });

  it('identifies Apple CLT and reports a missing Homebrew installer', async () => {
    // This source exists on the sanctioned macOS test host. No installer runs.
    ctx.env.PATH = '/usr/bin:/bin';
    const native = ctx.git;
    ctx.git = (args, options) => args[0] === '--version' ? { status: 0, stdout: 'git version 2.39.2 (Apple Git-143)\n' } : native(args, options);
    expect(await run('update')).toBe(1);
    expect(report().error).toContain('Homebrew');
  });

  it.each([true, false])('verifies Homebrew even when Apple Git is first on PATH (already installed: %s)', async installed => {
    ctx.env.PATH = `/usr/bin:${f.bin}`;
    const brewGit = path.join(f.bin, 'git');
    if (installed) fs.writeFileSync(updated, 'done');
    else fs.rmSync(brewGit);
    f.writeBin('brew', `
      import fs from 'node:fs';
      import path from 'node:path';
      const args = process.argv.slice(2);
      fs.appendFileSync(process.env.SPEC_CALLS, JSON.stringify(['brew', ...args]) + '\\n');
      if (args[0] === '--prefix') console.log(process.env.SPEC_BREW_PREFIX);
      if (args[0] === 'install') fs.writeFileSync(path.join(process.env.SPEC_BREW_PREFIX, 'bin', 'git'), '#!/bin/sh', { mode: 0o755 });
    `);
    const native = ctx.git;
    ctx.git = (args, options) => {
      if (args[0] === '--version') {
        return { status: 0, stdout: options.binary === fs.realpathSync('/usr/bin/git') ? 'git version 2.50.1 (Apple Git-151)\n' : 'git version 2.56.0\n' };
      }
      return native(args, options);
    };
    expect(await run()).toBe(0);
    expect(report()).toMatchObject({ install_source: 'apple-clt', versions_behind: 3 });
    expect(await run('update', '--scheduled')).toBe(0);
    expect(report()).toMatchObject({ ok: true, updated: !installed, cli: { version: '2.56.0', install_source: 'brew', versions_behind: 0 } });
    if (!installed) expect(f.calls()).toContainEqual(['brew', 'install', 'git']);
    else expect(f.calls().some(args => args[0] === 'brew' && ['install', 'upgrade'].includes(args[1]))).toBe(false);
  });

  it('does not infer a pass from a failed build-options command', async () => {
    const native = ctx.git;
    ctx.git = (args, options) => args[0] === 'version' ? { status: 128 } : native(args, options);
    expect(await run()).toBe(1);
    expect(report().error).toContain('build options');
  });

  it('requires the host state path and rejects invalid flags', async () => {
    delete f.env.TR_PLUGIN_STATE_DIR;
    expect(await run()).toBe(1);
    expect(report().error).toContain('TR_PLUGIN_STATE_DIR');
    expect(await run('update', '--all-nodes')).toBe(1);
    expect(report().error).toContain('Use cli');
  });
});
