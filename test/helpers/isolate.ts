import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll } from 'vitest'

/**
 * Run before every test file: should anything reach for the embedded
 * database without a test database set up — a config read too early, say —
 * it starts an empty one of its own in a temporary directory, never the
 * development database in .data/id. So too the embedded S3, whose port is
 * otherwise taken for one already serving the same files: a dev server's.
 */
const dir = mkdtempSync(path.join(tmpdir(), 'fg-id-test-'))
process.env.FG_ID_DATA_DIR = dir
process.env.FG_ID_EMBEDDED_DATABASE_PORT = String(55000 + (process.pid % 1000))
process.env.FG_ID_EMBEDDED_S3_PORT = String(56000 + (process.pid % 1000))

// A test's database is a real one as far as anything here knows, and the keys
// in a real one are encrypted.
process.env.FG_ID_SECRET = 'a-secret-only-tests-have'

// Nor the name in the `brand/` of whichever distribution this is checked out in.
process.env.FG_ID_NAME ??= 'FairGarden'

afterAll(() => rmSync(dir, { recursive: true, force: true }))
