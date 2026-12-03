import { test, expect } from 'vitest';
import fs from 'node:fs';

test('Git Home registers its declared interface and uses the declared tokens', () => {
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

test('every declared operation is bound by a page block', () => {
  const manifest = JSON.parse(fs.readFileSync(new URL('../plugin.json', import.meta.url), 'utf8'));
  const chunks = new URL('../ui/chunks/', import.meta.url);
  const list = (frontmatter, key) => frontmatter.match(new RegExp(`^${key}:\\s*\\[(.*)\\]\\s*$`, 'm'))?.[1]
    .split(',').map(value => value.trim()).filter(Boolean) ?? [];
  const covered = new Set();
  for (const file of fs.readdirSync(chunks).filter(name => name.endsWith('.md'))) {
    const frontmatter = fs.readFileSync(new URL(file, chunks), 'utf8').split(/^---\s*$/m)[1] ?? '';
    if (list(frontmatter, 'surfaces').includes('page')) for (const name of list(frontmatter, 'operations')) covered.add(name);
  }
  const declared = manifest.cli.subcommands.map(operation => operation.name);

  expect(declared.filter(name => !covered.has(name))).toEqual([]);
  expect([...covered].filter(name => !declared.includes(name))).toEqual([]);
});
