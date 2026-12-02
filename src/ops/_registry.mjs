import { existsSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { trJson } from './_support.mjs';

function repositoryRows(value) {
  const rows = Array.isArray(value) ? value : value?.projects || value?.brains || value?.repositories;
  return Array.isArray(rows) ? rows : null;
}

export function registeredRepositories(ctx) {
  let rows;
  try { rows = repositoryRows(trJson(ctx, ['brain', 'list', '--json'])); } catch { /* Older brain list has no JSON mode. */ }
  if (!rows) {
    const file = ctx.env?.GIT_PLUGIN_REGISTRY_FILE || path.join(ctx.env?.TR_GLOBAL_BRAIN || ctx.env?.TR_SECRETS_BRAIN || path.join(os.homedir(), '.agent', 'skills', 'total-recall'), 'config', 'project-registry.json');
    rows = repositoryRows(JSON.parse(readFileSync(file, 'utf8')));
    if (!rows) throw new Error('Project registry has no repository list');
  }

  const directories = new Set();
  const errors = [];
  for (const [index, row] of rows.entries()) {
    if (row?.kind === 'global') continue;
    const directory = typeof row === 'string' ? row : row?.path || row?.root || row?.projectPath;
    if (typeof directory === 'string' && path.isAbsolute(directory) && !directory.includes('\0')) {
      directories.add(directory);
      continue;
    }
    const diagnostic = { row: index + 1 };
    if (typeof row?.name === 'string' && row.name) diagnostic.name = row.name;
    if (typeof directory === 'string' && directory) diagnostic.path = directory;
    const labels = [diagnostic.name, diagnostic.path].filter(Boolean).map(label => JSON.stringify(label));
    const detail = labels.length ? ` (${labels.join(', ')})` : '';
    diagnostic.error = `Project registry row ${diagnostic.row}${detail} has an invalid repository path. Supply an absolute path.`;
    errors.push(diagnostic);
  }
  return { directories: [...directories], errors };
}

/** A registered brain can be a plain folder. A missing path is a failure. */
export function registeredPathState(directory, ctx) {
  if (!existsSync(directory)) return 'missing';
  const inside = ctx.git(['-C', directory, 'rev-parse', '--is-inside-work-tree']);
  return inside.status === 0 && String(inside.stdout).trim() === 'true' ? 'repository' : 'not-a-repository';
}
