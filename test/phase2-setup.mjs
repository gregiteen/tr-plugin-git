import { beforeEach, afterEach } from 'vitest';
import { chmodSync, statSync, mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const stub = fileURLToPath(new URL('./phase2-service-stub.mjs', import.meta.url));
if ((statSync(stub).mode & 0o111) === 0) chmodSync(stub, 0o755);
process.env.GIT_PLUGIN_TR_BIN = stub;
process.env.GIT_PLUGIN_GH_BIN = stub;
process.env.TR_PACKAGE_ROOT = path.resolve(path.dirname(require.resolve('total-recall-brain/src/core/plugin-state-store.mjs')), '../..');
process.env.GIT_CONFIG_GLOBAL = os.devNull;
process.env.GIT_CONFIG_NOSYSTEM = '1';
let state;
beforeEach(() => {
  state = mkdtempSync(path.join(os.tmpdir(), 'git-plugin-state-test-'));
  process.env.TR_PLUGIN_STATE_DIR = state;
});
afterEach(() => rmSync(state, { recursive: true, force: true }));
