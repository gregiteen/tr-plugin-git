import { defineConfig } from 'vitest/config'

/**
 * Run this plugin's own specs only.
 *
 * `.agent/skills/total-recall/plugins/*` holds the brain's installed plugins,
 * which include symlinks to other plugin repositories. Walking into them makes
 * `npm test` collect another plugin's suite, which then fails for reasons that
 * have nothing to do with this repository.
 */
export default defineConfig({
  test: {
    env: { GIT_EDITOR: 'true' },
    testTimeout: 60000,
    include: ['*.{test,spec}.{mjs,js,ts}', 'test/**/*.{test,spec}.{mjs,js,ts}', 'src/**/*.{test,spec}.{mjs,js,ts}'],
    setupFiles: ['./test/phase2-setup.mjs'],
    exclude: [
      '**/node_modules/**',
      '**/.agent/**',
      '**/.agents/**',
      '**/.claude/**',
      '**/.hermes/**',
      '**/dist/**',
      '**/bricks/**',
    ],
  },
})
