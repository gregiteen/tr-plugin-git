import { createHash } from 'node:crypto';
import { gitText, helpOnly, invocation, outgoingCommits, prospectiveCommit, trJson } from './_support.mjs';

const sha256 = value => createHash('sha256').update(value).digest('hex');

/** This cache belongs to one check. Reload on the next check to observe rotation. */
export function fingerprints(ctx) {
  let metadata = trJson(ctx, ['auth', 'secret', 'list', '--json']);
  const rows = Array.isArray(metadata) ? metadata : metadata.keys;
  if (!Array.isArray(rows)) throw new Error('Auth store returned no key list');
  const hashes = [];
  for (const row of rows) {
    const key = typeof row === 'string' ? row : row.key || row.name;
    if (row.set === false) continue;
    if (typeof key !== 'string' || !key || key.startsWith('-')) throw new Error('Auth store returned an invalid key');
    let result = trJson(ctx, ['auth', 'secret', 'get', key, '--json']);
    if (result.found === false || typeof result.value !== 'string') throw new Error(`Auth key ${key} is unavailable`);
    if ([...result.value].length >= 8) {
      const bytes = Buffer.from(result.value, 'utf8');
      hashes.push({ key, length: bytes.length, hash: sha256(bytes) });
      bytes.fill(0);
    }
    result.value = undefined;
    result = null;
  }
  metadata = null;
  return hashes;
}

/** Hash each window of a known length. Values are never retained or printed. */
export function matchFingerprints(content, hashes) {
  const buffer = Buffer.isBuffer(content) ? content : Buffer.from(content);
  const lengths = new Map();
  for (const entry of hashes) {
    if (!lengths.has(entry.length)) lengths.set(entry.length, new Map());
    const map = lengths.get(entry.length);
    map.set(entry.hash, [...(map.get(entry.hash) || []), entry.key]);
  }
  const found = new Set();
  for (const [length, entries] of lengths) {
    for (let i = 0; i + length <= buffer.length; i += 1) {
      for (const key of entries.get(sha256(buffer.subarray(i, i + length))) || []) found.add(key);
    }
  }
  return [...found];
}

export function checkSecrets(args, ctx) {
  const call = invocation(args, ctx);
  if (!['commit', 'push'].includes(call.command) || helpOnly(args)) return;
  let prospective;
  try {
    if (call.command === 'commit') { prospective = prospectiveCommit(call.ctx, call.args); call.ctx = prospective.ctx; }
    const hashes = fingerprints(call.ctx);
    if (!hashes.length) return;
    const matches = new Set();
    const scan = text => { for (const key of matchFingerprints(text, hashes)) matches.add(key); };
    if (call.command === 'commit') {
      scan(gitText(call.ctx, ['diff', '--cached', '--no-ext-diff', '--no-textconv', '--binary', '--']));
      const paths = gitText(call.ctx, ['diff', '--cached', '--name-only', '--diff-filter=ACMRT', '-z', '--']).split('\0').filter(Boolean);
      for (const file of paths) {
        const row = call.ctx.git(['show', `:${file}`], { encoding: null });
        if (row.error || row.status !== 0) throw new Error('Cannot scan a staged object');
        scan(row.stdout);
      }
    } else {
      const scanned = new Set();
      for (const commit of outgoingCommits(call.ctx, call.args)) {
        scan(gitText(call.ctx, ['show', '--format=fuller', '--root', '--no-ext-diff', '--no-textconv', '--binary', commit, '--']));
        // Read raw blobs too. A binary patch does not contain the original bytes.
        const objects = gitText(call.ctx, ['ls-tree', '-r', '-z', commit]).split('\0').filter(Boolean);
        for (const entry of objects) {
          const m = entry.match(/^\d+ blob ([a-f0-9]+)\t/);
          if (!m || scanned.has(m[1])) continue;
          scanned.add(m[1]);
          const row = call.ctx.git(['cat-file', 'blob', m[1]], { encoding: null });
          if (row.error || row.status !== 0) throw new Error('Cannot scan an outgoing object');
          scan(row.stdout);
        }
      }
    }
    if (matches.size) return { refuse: `Auth secret match: ${[...matches].sort().join(', ')}` };
  } catch {
    return { refuse: 'Secret firewall could not complete. Check auth store and repository access.' };
  } finally { prospective?.cleanup(); }
}

export const guards = [{ name: 'secret-firewall', before: checkSecrets }];
