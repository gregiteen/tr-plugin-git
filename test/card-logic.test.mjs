import { test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

test('git card exports custom element and adheres to token contracts', () => {
  const cardPath = path.resolve('ui/card.js');
  const source = fs.readFileSync(cardPath, 'utf8');

  expect(source).toContain('customElements.define');
  expect(source).toContain('tr-git-card');
  expect(source).toContain('--face-ok');
  expect(source).toContain('--face-warn');
  expect(source).toContain('--face-danger');
  expect(source).toContain('--text-primary');
  expect(source).toContain('--border');
  expect(source).toContain('min-height: 44px');
});
