import path from 'node:path'
import { compileLocale } from '@fairgarden/localization'
import { defineConfig } from 'vitest/config'

/** What the Next.js plugin's loader does with a message file: the emails' are in one. */
const fluent = {
  name: 'fluent',
  enforce: 'pre' as const,
  transform: (code: string, id: string) =>
    id.endsWith('.ftl') ? { code: `export default ${JSON.stringify(compileLocale(code, id).compiled)}`, map: null } : undefined,
}

// Unit tests: test/**/*.test.ts. The browser tests are Playwright's, in e2e/.
export default defineConfig({
  plugins: [fluent],
  resolve: {
    alias: { '@fairgarden/id': path.resolve(import.meta.dirname) },
  },
  test: {
    include: ['test/**/*.test.ts'],
    // Never the development database, whatever a test gets wrong.
    setupFiles: ['test/helpers/isolate.ts'],
    environment: 'node',
    // Transformed, as in a distribution, where it is the workspace's source: its
    // published build imports its emails' parts without an extension, which
    // Node's own ESM resolution cannot find. The policy is, so that a test that
    // loads the app anew, as another release of it, has that anew as well.
    server: { deps: { inline: ['@fairgarden/design', '@fairgarden/policy'] } },
    // Each file gets its own process, so its own database and config.
    pool: 'forks',
    testTimeout: 20_000,
    hookTimeout: 30_000,
  },
})
