import { describe, it, expect } from 'vitest';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { loadRegistry } from '../cli.mjs';
describe('registry', () => {
  it('loads operations and guards from a directory and refuses duplicate names', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ops-'));
    fs.writeFileSync(path.join(dir, 'a.mjs'), "export const operations = { hello: { summary: 's', run: () => 0 } }; export const guards = [{ name: 'g', before: () => undefined }];");
    const r = await loadRegistry(dir);
    expect(Object.keys(r.operations)).toEqual(['hello']);
    expect(r.guards.map(g => g.name)).toEqual(['g']);
    fs.writeFileSync(path.join(dir, 'b.mjs'), "export const operations = { hello: { summary: 's', run: () => 0 } };");
    await expect(loadRegistry(dir)).rejects.toThrow(/defined twice/);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
