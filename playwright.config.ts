import { defineConfig, devices } from '@playwright/test'

/**
 * Browser tests for the id service, run against a production build with a
 * mock service to sign in to (e2e/mock-service.ts). Nothing outside this
 * repository is needed: `pnpm test:e2e`. The servers start in order, so the last
 * serves the build of the one before.
 */

const ID = 'http://localhost:3110'
const MOCK = 'http://localhost:3111'
/** The same build, on a site nobody has opened yet. */
const NEW = 'http://localhost:3112'
/** And another, whose organization has no documents: where who holds what is written down, until a meeting says it. */
const POSITIONS = 'http://localhost:3113'

export default defineConfig({
  testDir: 'e2e',
  // Every test signs up its own person, so they can share the server.
  fullyParallel: true,
  workers: process.env.CI ? 2 : 3,
  retries: process.env.CI ? 1 : 0,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: ID,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'node e2e/mock-service.ts',
      url: `${MOCK}/health`,
      env: { MOCK_PORT: '3111', ID_URL: ID },
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'node e2e/serve.ts',
      url: `${ID}/.well-known/openid-configuration`,
      timeout: 300_000,
      reuseExistingServer: !process.env.CI,
      env: {
        ID_PORT: '3110',
        // One tenant, so the mock services enrol through the environment and
        // nothing has a tenant in its path.
        FG_TENANT: 'localhost',
        FG_ID_URL: ID,
        // Called something else in French, as an organization may be, and so is the service.
        FG_ID_NAME: JSON.stringify({ en: 'Test Garden', fr: 'Jardin d’essai' }),
        FG_ID_DATA_DIR: 'e2e/.data',
        FG_ID_EMBEDDED_DATABASE_PORT: '54410',
        FG_ID_EMBEDDED_S3_PORT: '54411',
        FG_ID_SERVICE_MOCK_URL: MOCK,
        FG_ID_SERVICE_MOCK_NAME: JSON.stringify({ en: 'Mock Service', fr: 'Service fictif' }),
        // It delivers for all of them, and is told how to reach people. What this service sends stays in its own mailbox, to be read here.
        FG_ID_SERVICE_POST_URL: `${MOCK}/post`,
        FG_ID_SERVICE_POST_NAME: 'Post Room',
        FG_ID_DELIVERY_URL: `${MOCK}/post`,
        FG_ID_MOCK_EMAIL: 'true',
        FG_ID_SERVICE_TRAINING_URL: `${MOCK}/training`,
        FG_ID_SERVICE_TRAINING_NAME: 'Training',
        FG_ID_SERVICE_TRAINING_CLAIMS: 'training',
        // It keeps the membership, and who has which role.
        FG_ID_SERVICE_MEMBERS_URL: `${MOCK}/members`,
        FG_ID_SERVICE_MEMBERS_NAME: 'Members',
        FG_ID_SERVICE_MEMBERS_CLAIMS: 'membership',
        // No use to anybody who does not say what training they have.
        FG_ID_SERVICE_GATE_URL: MOCK,
        FG_ID_SERVICE_GATE_REQUIRES: 'training',
        // Nor to anybody who keeps their legal name from it, as one that handles money is.
        FG_ID_SERVICE_BANK_URL: MOCK,
        FG_ID_SERVICE_BANK_REQUIRES: 'legal_name',
        // An organization's documents, as a deployment goes by them.
        E2E_POLICY: 'examples/privacy',
      },
    },
    {
      command: 'node e2e/serve.ts',
      url: `${NEW}/.well-known/openid-configuration`,
      timeout: 120_000,
      reuseExistingServer: !process.env.CI,
      env: {
        ID_PORT: '3112',
        FG_TENANT: 'localhost',
        FG_ID_URL: NEW,
        FG_ID_NAME: 'New Garden',
        FG_ID_DATA_DIR: 'e2e/.new',
        FG_ID_EMBEDDED_DATABASE_PORT: '54412',
        FG_ID_EMBEDDED_S3_PORT: '54413',
        // Whoever opens it has this, and the service that keeps the membership invites the rest.
        FG_SETUP_KEY: 'the-key-to-the-new-garden-gate',
        FG_ID_SERVICE_MEMBERS_URL: MOCK,
        FG_ID_SERVICE_MEMBERS_CLAIMS: 'membership',
        E2E_SKIP_BUILD: '1',
      },
    },
    {
      command: 'node e2e/serve.ts',
      url: `${POSITIONS}/.well-known/openid-configuration`,
      timeout: 120_000,
      reuseExistingServer: !process.env.CI,
      env: {
        ID_PORT: '3113',
        FG_TENANT: 'localhost',
        FG_ID_URL: POSITIONS,
        FG_ID_NAME: 'Elm Street Garden',
        FG_ID_DATA_DIR: 'e2e/.positions',
        FG_ID_EMBEDDED_DATABASE_PORT: '54414',
        FG_ID_EMBEDDED_S3_PORT: '54415',
        FG_SETUP_KEY: 'the-key-to-elm-street-garden',
        FG_ID_SERVICE_MEMBERS_URL: `${MOCK}/members`,
        FG_ID_SERVICE_MEMBERS_NAME: 'Members',
        FG_ID_SERVICE_MEMBERS_CLAIMS: 'membership',
        // It keeps the meetings, and says who was elected.
        FG_ID_SERVICE_MEETINGS_URL: `${MOCK}/meetings`,
        FG_ID_SERVICE_MEETINGS_NAME: 'Meetings',
        E2E_SKIP_BUILD: '1',
      },
    },
  ],
})
