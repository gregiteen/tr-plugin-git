#!/usr/bin/env node
// Fixture services only. This executable never reads the host auth store.
import fs from 'node:fs';
const args = process.argv.slice(2);
const secrets = JSON.parse(process.env.GIT_PLUGIN_TEST_SECRETS || '{}');
const emit = value => process.stdout.write(JSON.stringify(value));
if (process.env.GIT_PLUGIN_TEST_SERVICE_FAIL === '1') {
  process.stderr.write('Fixture service failure');
  process.exitCode = 1;
} else if (process.env.GIT_PLUGIN_TEST_AUTH_INACTIVE === '1' && args[0] === 'auth') {
  process.stderr.write('Error executing plugin command: Plugin auth is inactive; run total-recall plugin on auth');
  process.exitCode = 1;
} else if (args[0] === 'auth' && args[2] === 'list') emit({ keys: Object.keys(secrets).map(key => ({ key, set: true })) });
else if (args[0] === 'auth' && args[2] === 'scan') {
  const text = fs.readFileSync(0, 'utf8');
  const keys = Object.entries(secrets).filter(([, v]) => typeof v === 'string' && v.length >= 8 && text.includes(v)).map(([k]) => k);
  emit({ ok: !keys.length, leak: keys.length > 0, keys });
  if (keys.length) process.exitCode = 1;
} else if (args[0] === 'auth' && args[2] === 'get') emit({ found: args[3] in secrets, value: secrets[args[3]] });
else if (args[0] === 'repo' && args[1] === 'view') emit({ visibility: process.env.GIT_PLUGIN_TEST_VISIBILITY || 'PRIVATE' });
else if (args[0] === 'brain') {
  if (process.env.GIT_PLUGIN_TEST_REGISTRY_FALLBACK) process.stdout.write('Legacy brain list');
  else if (process.env.GIT_PLUGIN_TEST_BRAIN_LIST) emit(JSON.parse(process.env.GIT_PLUGIN_TEST_BRAIN_LIST));
  else emit({ projects: JSON.parse(process.env.GIT_PLUGIN_TEST_REPOS || '[]').map(path => ({ path })) });
} else if (args[0] === 'mesh' && args[1] === 'nodes') emit({ nodes: JSON.parse(process.env.GIT_PLUGIN_TEST_NODES || '[]') });
else if (args[0] === 'mesh' && args[1] === 'exec') {
  if (process.env.GIT_PLUGIN_TEST_MESH_LOG) fs.appendFileSync(process.env.GIT_PLUGIN_TEST_MESH_LOG, JSON.stringify(args) + '\n');
  const replies = JSON.parse(process.env.GIT_PLUGIN_TEST_MESH_REPLIES || '{}');
  const reply = replies[args[2]] || { exitCode: 1, stdout: '' };
  emit(reply);
  process.exitCode = reply.exitCode;
} else { process.exitCode = 1; }
