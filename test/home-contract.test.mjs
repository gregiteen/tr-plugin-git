import { test, expect } from 'vitest';
import fs from 'node:fs';

test('Git Sentinel Home registers its declared interface and uses the declared tokens', () => {
  const manifest = JSON.parse(fs.readFileSync(new URL('../plugin.json', import.meta.url), 'utf8'));
  const home = manifest.ui.elements.find(element => element.id === manifest.ui.home);
  const source = fs.readFileSync(new URL(`../${home.module}`, import.meta.url), 'utf8');

  expect(home.kind).toBe('panel');
  expect(source).toContain(`customElements.define('${home.tag}'`);
  expect(manifest.ui.design_tokens).toBe('DESIGN.md');
  expect(manifest.auth).toMatchObject({ plugin: 'auth', session_verification: true });
  for (const token of [...home.tokens, ...home.optional_tokens]) expect(source).toContain(`var(--${token}`);
  expect(source).toMatch(/min-height:\s*44px/);
});
