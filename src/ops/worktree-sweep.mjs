import { createHash, randomUUID } from 'node:crypto';
import { lstatSync, mkdirSync, readdirSync, realpathSync, renameSync, rmSync, statfsSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { registeredPathState, registeredRepositories } from './_registry.mjs';
import { failure, gitText, helpOnly, invocation, output, tr } from './_support.mjs';
import { checkoutContext, HOUR_MS, inspectTree, listWorktrees, processSnapshot, within } from './_worktree-inspection.mjs';
import { defaultBranch } from './unmerged.mjs';

const ALERT_AGE = 7 * 24 * HOUR_MS;
const IN_PROGRESS = ['MERGE_HEAD', 'MERGE_AUTOSTASH', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'REBASE_HEAD',
  'BISECT_START', 'rebase-apply', 'rebase-merge', 'sequencer', 'index.lock'];

function exists(file) {
  try { lstatSync(file); return true; }
  catch (error) { if (error.code === 'ENOENT') return false; throw error; }
}

function originDefault(local) {
  const head = gitText(local, ['ls-remote', '--symref', '--exit-code', 'origin', 'HEAD']).split('\n');
  const ref = head.find(line => line.startsWith('ref: refs/heads/') && line.endsWith('\tHEAD'))?.slice(5, -5);
  const advertised = head.find(line => /^(?:[a-f0-9]{40}|[a-f0-9]{64})\tHEAD$/.test(line))?.split('\t')[0];
  if (!ref || !advertised || local.git(['check-ref-format', ref]).status !== 0) {
    throw new Error('Origin did not advertise a default branch and commit');
  }
  const isolated = `refs/total-recall/worktree-sweep/${randomUUID()}`;
  try {
    gitText(local, ['fetch', '--no-auto-gc', '--no-tags', '--no-recurse-submodules', '--no-write-fetch-head',
      '--refmap=', 'origin', `${ref}:${isolated}`], { timeout: 30000 });
    const tip = gitText(local, ['rev-parse', '--verify', `${isolated}^{commit}`]).trim();
    if (tip !== advertised) throw new Error('The origin default branch moved during fetch');
    return { name: ref.slice('refs/heads/'.length), tip };
  } finally {
    gitText(local, ['update-ref', '-d', isolated]);
  }
}

function stashOrigins(local) {
  const ref = local.git(['show-ref', '--verify', '--quiet', 'refs/stash']);
  if (ref.status === 1) return [];
  if (ref.status !== 0) throw new Error('Could not read the stash ref');
  return gitText(local, ['reflog', 'show', '--format=%P%x00%gs', 'refs/stash']).split('\n').filter(Boolean).map(row => {
    const [parents, description] = row.split('\0');
    const branch = description?.match(/^(?:WIP on|On) ([^:]+):/)?.[1] ?? null;
    return { branch, base: parents.split(' ')[0] };
  });
}

function evidenceOfStash(work, tree, stashes) {
  if (!stashes.length) return false;
  if (stashes.some(stash => !stash.branch || stash.branch === tree.branch)) return true;
  // Stashes are shared. Git records the branch and base, but no worktree ID.
  // Check the worktree's own HEAD reflog for previous checkouts and detached tips.
  const history = gitText(work, ['reflog', 'show', '--format=%H%x00%gs', 'HEAD']).split('\n').filter(Boolean);
  if (!history.length) return true;
  return stashes.some(stash => history.some(row => {
    const [oid, subject] = row.split('\0');
    if (oid === stash.base || stash.branch === '(no branch)' && !tree.branch) return true;
    return subject?.startsWith(`checkout: moving from ${stash.branch} to `) ||
      (subject?.startsWith('checkout: moving from ') && subject.endsWith(` to ${stash.branch}`));
  }));
}

function localProtection(local, tree, stashes) {
  const work = checkoutContext(local.rootContext, tree.path);
  const reasons = [];
  try {
    const gitDir = gitText(work, ['rev-parse', '--absolute-git-dir']).replace(/\n$/, '');
    if (IN_PROGRESS.some(name => exists(path.join(gitDir, name)))) reasons.push('Git operation in progress');
    const index = gitText(work, ['ls-files', '-v', '-z']);
    if (index.split('\0').some(entry => /^[a-zS] /.test(entry))) reasons.push('index has hidden or sparse paths');
    if (evidenceOfStash(work, tree, stashes)) reasons.push('stash may belong to this worktree');
  } catch { reasons.push('cannot verify Git operation, index or stashes'); }
  return reasons;
}

function classify(tree, { local, otherTrees, processes, refs, stashes, now, idleMs, remoteError, registeredPaths = [], pluginPaths = [] }) {
  const row = inspectTree(tree, local, refs, processes, { ignored: true, details: true });
  const reasons = [...row.errors];
  if (remoteError) reasons.push(remoteError);
  if (row.locked) reasons.push('worktree is locked');
  if (row.inUse === true) reasons.push('running process uses the worktree');
  if (row.inUse === null) reasons.push('cannot verify running processes');
  if (row.exists === false) {
    // A missing branch checkout still has its branch. A missing detached
    // checkout may be the only live ref to its commit.
    if ((!row.branch && row.unmergedCommits !== 0)) reasons.push('missing detached checkout may hold commits outside the default branch');
    return { ...row, action: reasons.length ? 'kept' : 'would-prune', reasons: reasons.length ? reasons : ['folder is missing'] };
  }
  if (!row.exists) return { ...row, action: 'kept', reasons };
  if (row.prunable) reasons.push('Git marks the existing checkout prunable');
  if (otherTrees.some(other => other.path !== tree.path && within(tree.path, other.path))) reasons.push('contains another registered worktree');
  if (registeredPaths.some(file => within(tree.path, file) && !within(file, tree.path))) reasons.push('contains another registered repository');
  if (pluginPaths.some(file => within(tree.path, file))) reasons.push('contains a live plugin');
  if (row.unmergedCommits === null) reasons.push('cannot verify commit reachability');
  else if (row.unmergedCommits > 0) reasons.push(`${row.unmergedCommits} commit(s) outside the default branch`);
  if (row.uncommitted > 0) reasons.push(`${row.uncommitted} uncommitted file(s)`);
  if (row.ignored > 0) reasons.push(`${row.ignored} ignored untracked path(s)`);
  if (idleMs !== null) {
    if (row.lastCommitMs === null) reasons.push('last commit time is unknown');
    else if (now - row.lastCommitMs < idleMs) reasons.push('last commit is too recent');
    if (row.lastChangeMs === null) reasons.push('last file change is unknown');
    else if (now - row.lastChangeMs < idleMs) reasons.push('last file change is too recent');
  }
  reasons.push(...localProtection(local, row, stashes));
  return { ...row, action: reasons.length ? 'kept' : 'would-remove', reasons: reasons.length ? reasons : ['clean, unused and landed'] };
}

function checkedRemoval(initial, options) {
  const { local } = options;
  const trees = listWorktrees(local);
  const tree = trees.slice(1).find(entry => entry.path === initial.path);
  if (!tree) return { ...initial, action: 'kept', reasons: ['linked registration changed during sweep'] };
  const latest = classify(tree, { ...options, otherTrees: trees, processes: processSnapshot(), stashes: stashOrigins(local) });
  if (latest.action !== initial.action || tree.head !== initial.head || tree.branch !== initial.branch) {
    return { ...latest, action: 'kept', reasons: latest.action === 'kept' ? latest.reasons : ['worktree changed during sweep'] };
  }
  // Git performs its own clean and lock checks. Pin the max untracked setting
  // even if the repository normally hides untracked files from status.
  const result = local.git(['-c', 'status.showUntrackedFiles=all', '-c', 'core.fsmonitor=false',
    'worktree', 'remove', '--', tree.path]);
  if (result.status !== 0) {
    return { ...latest, action: 'kept', error: 'Git refused targeted worktree removal',
      reasons: ['Git refused targeted worktree removal'] };
  }
  const gone = !exists(tree.path) && !listWorktrees(local).some(entry => entry.path === tree.path);
  return gone ? { ...latest, action: initial.action === 'would-prune' ? 'pruned' : 'removed' }
    : { ...latest, action: 'kept', error: 'Could not verify removal', reasons: ['could not verify removal'] };
}

function sweepRepository(local, trees, settings) {
  const report = { path: trees[0]?.path ?? local.cwd, defaultBranch: null, originCommit: null, worktrees: [], errors: [] };
  if (trees.length < 2) return report;
  let refs = defaultBranch(local)?.refs;
  let remoteError;
  try {
    const origin = originDefault(local);
    report.defaultBranch = origin.name;
    report.originCommit = origin.tip;
    refs = [origin.tip];
  } catch (error) {
    remoteError = 'could not fetch and verify the default branch on origin';
    report.errors.push(`${remoteError} (${error.message})`);
  }
  let stashes;
  try { stashes = stashOrigins(local); }
  catch {
    stashes = [{ branch: null }];
    report.errors.push('could not verify stashes');
  }
  for (const tree of trees.slice(1)) {
    try {
      const options = { ...settings, local, refs, stashes, remoteError, otherTrees: trees };
      let row = classify(tree, options);
      if (settings.apply && row.action !== 'kept') row = checkedRemoval(row, options);
      if (row.error) report.errors.push(`${row.path}: ${row.error}`);
      if (row.errors?.length) report.errors.push(`${row.path}: ${row.errors.join(', ')}`);
      report.worktrees.push(row);
    } catch {
      report.errors.push(`${tree.path}: could not verify worktree safety`);
      report.worktrees.push({ ...tree, action: 'kept', reasons: ['could not verify worktree safety'] });
    }
  }
  return report;
}

function brainDir(ctx) {
  return ctx.env?.TR_GLOBAL_BRAIN_DIR || ctx.env?.TR_GLOBAL_BRAIN || path.join(os.homedir(), '.agent', 'skills', 'total-recall');
}

function freeBytes(directory) {
  try {
    const { bavail, bsize } = statfsSync(directory);
    return bavail * bsize;
  } catch { return null; }
}

function livePluginTargets(ctx) {
  const dir = path.join(brainDir(ctx), 'plugins');
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw new Error('Cannot verify linked plugin checkouts');
  }
  return entries.filter(entry => entry.isSymbolicLink()).flatMap(entry => {
    try { return [realpathSync(path.join(dir, entry.name))]; }
    catch (error) {
      if (error.code === 'ENOENT') return [];
      throw new Error('Cannot verify a linked plugin checkout');
    }
  });
}

export function sweepWorktrees(ctx, { apply = false, idleHours = 6, now = Date.now() } = {}) {
  const { directories, errors } = registeredRepositories(ctx);
  const repositories = [];
  const commonDirs = new Set();
  const registeredPaths = directories.map(file => {
    try { return realpathSync(file); } catch { return file; }
  });
  const settings = { apply, now, idleMs: idleHours * HOUR_MS, processes: processSnapshot(),
    registeredPaths, pluginPaths: livePluginTargets(ctx) };
  const freeBeforeBytes = freeBytes(brainDir(ctx));
  for (const directory of directories) {
    const local = checkoutContext(ctx, directory);
    try {
      const state = registeredPathState(directory, ctx, { includeBare: true });
      if (state === 'not-a-repository') continue;
      if (state === 'missing') { errors.push({ path: directory, error: 'Registered path does not exist' }); continue; }
      const common = gitText(local, ['rev-parse', '--path-format=absolute', '--git-common-dir']).replace(/\n$/, '');
      const key = realpathSync(common);
      if (commonDirs.has(key)) continue;
      commonDirs.add(key);
      const trees = listWorktrees(local);
      const primary = trees.length ? checkoutContext(ctx, trees[0].path) : local;
      repositories.push(sweepRepository(primary, trees, settings));
    } catch { errors.push({ path: directory, error: 'Could not inspect repository worktrees' }); }
  }
  return { ok: errors.length === 0 && repositories.every(repo => !repo.errors.length), host: os.hostname(),
    observedAt: new Date(now).toISOString(), apply, idleHours, freeBeforeBytes, freeAfterBytes: freeBytes(brainDir(ctx)),
    repositories, errors };
}

export function staleWorktrees(report, now) {
  return report.repositories.flatMap(repo => repo.worktrees.filter(tree => tree.action === 'kept' && tree.exists === true
    && tree.createdMs !== null && now - tree.createdMs > ALERT_AGE
    && ((repo.originCommit && tree.unmergedCommits > 0) || tree.uncommitted > 0)));
}

function persistReport(ctx, report) {
  const dir = path.join(brainDir(ctx), 'logs');
  const target = path.join(dir, 'git-worktree-sweep.json');
  const temp = `${target}.${randomUUID()}.tmp`;
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  try {
    writeFileSync(temp, JSON.stringify(report, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
    renameSync(temp, target);
  } finally { rmSync(temp, { force: true }); }
  return target;
}

function alertOldWork(ctx, report, now) {
  const old = staleWorktrees(report, now);
  if (!old.length) return null;
  const signature = createHash('sha256').update(JSON.stringify(old.map(row => row.path).sort())).digest('hex').slice(0, 16);
  const args = ['alerts', 'send', '--title', `Old Git worktrees need review on ${report.host}`,
    '--message', `${old.length} linked worktree(s) older than seven days still hold commits or file changes. See the local Git worktree sweep report.`,
    '--source', 'git', '--event-id', `git-worktree-${report.host}-${report.observedAt.slice(0, 10)}-${signature}`];
  try { tr(ctx, args); return { sent: true, count: old.length }; }
  catch { return { sent: false, count: old.length, error: 'Operator alerts delivery failed' }; }
}

function describe(report) {
  return [`Git worktree sweep on ${report.host}${report.apply ? '' : ' (preview)'}`,
    ...report.errors.map(error => error.error),
    ...report.repositories.flatMap(repo => [
      ...repo.errors.map(error => `${repo.path}: ${error}`),
      ...repo.worktrees.map(tree => `${tree.action} ${tree.path} (${tree.branch ?? 'detached HEAD'}): ${tree.reasons.join(', ')}`),
    ]),
    ...(report.reportPath ? [`Report: ${report.reportPath}`] : []),
  ].join('\n');
}

async function run(args, ctx) {
  try {
    const { values } = parseArgs({ args, options: {
      apply: { type: 'boolean' }, scheduled: { type: 'boolean' }, 'min-idle-hours': { type: 'string', default: '6' },
    } });
    const idleHours = Number(values['min-idle-hours']);
    if (!/^\d+(?:\.\d+)?$/.test(values['min-idle-hours']) || !Number.isFinite(idleHours * HOUR_MS)) {
      throw new Error('Supply a nonnegative number for --min-idle-hours');
    }
    if (values.scheduled && !values.apply) throw new Error('--scheduled requires --apply');
    const now = Date.now();
    const report = sweepWorktrees(ctx, { apply: values.apply, idleHours, now });
    if (values.scheduled) report.alert = alertOldWork(ctx, report, now);
    if (report.alert?.sent === false) report.ok = false;
    if (values.apply) {
      try { report.reportPath = persistReport(ctx, report); }
      catch { report.errors.push({ error: 'Could not save the worktree sweep report' }); report.ok = false; }
    }
    if (values.scheduled && !report.ok) {
      report.status = 'review';
      report.reviewSummary = 'Worktree sweep completed with incomplete coverage. Read the local sweep report.';
    }
    output(ctx, report, describe(report));
    return report.ok ? 0 : values.scheduled ? 2 : 1;
  } catch (error) { return failure(ctx, error); }
}

export const operations = {
  'worktree-sweep': { summary: 'Preview or remove safe linked worktrees across registered repositories',
    usage: 'worktree-sweep [--apply] [--min-idle-hours n] [--json]', run },
};

function ancestry(local, tip, base) {
  return local.git(['merge-base', '--is-ancestor', tip, base]).status;
}

let landing;
export const guards = [{
  name: 'landed worktree cleanup',
  before(args, ctx) {
    landing = null;
    const call = invocation(args, ctx);
    if (!['merge', 'commit'].includes(call.command) || helpOnly(args)) return;
    try {
      if (call.command === 'commit') {
        const pending = call.ctx.git(['rev-parse', '--verify', '--quiet', 'MERGE_HEAD']);
        if (pending.status !== 0) return;
      }
      const root = gitText(call.ctx, ['rev-parse', '--show-toplevel']).replace(/\n$/, '');
      const local = checkoutContext(ctx, root);
      const base = defaultBranch(local);
      if (!base) return;
      const ref = `refs/heads/${base.name}`;
      if (local.git(['symbolic-ref', '--quiet', 'HEAD']).stdout?.trim() !== ref) return;
      const before = gitText(local, ['rev-parse', '--verify', ref]).trim();
      const candidates = listWorktrees(local).slice(1).filter(tree => tree.branch && tree.head && ancestry(local, tree.head, before) === 1);
      if (candidates.length) landing = { local, ref, before, candidates };
    } catch { /* A read failure must not interfere with the merge itself. */ }
  },
  after(_args, _ctx, status) {
    const started = landing;
    landing = null;
    if (!started || status !== 0) return;
    const { local, ref, before, candidates } = started;
    const tip = gitText(local, ['rev-parse', '--verify', ref]).trim();
    if (tip === before || local.git(['symbolic-ref', '--quiet', 'HEAD']).stdout?.trim() !== ref) return;
    const otherTrees = listWorktrees(local);
    const stashes = stashOrigins(local);
    const processes = processSnapshot();
    const options = { local, refs: [tip], otherTrees, stashes, processes, idleMs: null,
      registeredPaths: registeredRepositories(local.rootContext).directories, pluginPaths: livePluginTargets(local.rootContext) };
    for (const old of candidates) {
      const tree = otherTrees.find(row => row.path === old.path && row.branch === old.branch && row.head === old.head);
      if (!tree || ancestry(local, old.head, tip) !== 0) continue;
      const row = classify(tree, options);
      if (row.action !== 'would-remove') {
        console.error(`Kept worktree ${row.path}: ${row.reasons.join(', ')}`);
        continue;
      }
      const result = checkedRemoval(row, options);
      console.error(result.action === 'removed' ? `Removed landed worktree ${row.path}`
        : `Kept worktree ${result.path}: ${result.reasons.join(', ')}`);
    }
  },
}];
