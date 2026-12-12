import { sql } from 'drizzle-orm'
import { revisionTable } from '@fairgarden/policy/drizzle'
// Relative, as drizzle-kit resolves no alias; types, so they load nothing.
/* eslint-disable no-relative-import-paths/no-relative-import-paths */
import type { Logos } from '../brand.ts'
import type { Gender } from '../gender.ts'
import type { Names } from '../names.ts'
/* eslint-enable no-relative-import-paths/no-relative-import-paths */
import {
  bigint,
  bigserial,
  boolean,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'

/**
 * The database, as Drizzle sees it. `pnpm db:generate` diffs this against the
 * last migration in `drizzle/` and writes the next one.
 *
 * Every table is prefixed `id_` so this can share a database with the other
 * services; one Neon database for a whole deployment is fine. Kept free of
 * imports from the rest of the app, because drizzle-kit loads it on its own.
 *
 * Every row belongs to a tenant: the hostname of the site it was made on, as
 * `@fairgarden/indicators` reads it from the route. It leads every primary
 * key and every index that finds a tenant's rows, so one tenant's lookups
 * never touch another's, and what has to be unique is unique per tenant: the
 * same email address can have an account on two sites. Only what serves the
 * whole deployment — sweeping expired rows, the policy revisions it has run —
 * is keyed without one.
 */

/** The OIDC `address` claim, as stored. */
export interface StoredAddress {
  formatted?: string
  street_address?: string
  locality?: string
  region?: string
  postal_code?: string
  country?: string
}

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow()

/** The tenant a row belongs to: its site's hostname, lowercase. */
const tenant = () => text('tenant').notNull()

/**
 * The sites this deployment serves, when it serves many: a request for any
 * other is not found, so nobody can make it keep keys or rows for a hostname
 * of their choosing. A deployment for one tenant (`FG_TENANT`) needs no row.
 */
export const tenants = pgTable('id_tenants', {
  tenant: text('tenant').primaryKey(),
  /** What people see on its pages and emails, instead of the deployment's own name. */
  name: text('name'),
  /** What it is called in other languages, where that is something else. */
  names: jsonb('names').$type<Names>().notNull().default({}),
  /** Shown instead of the deployment's own, in `brand/`. The files are kept in `storage.ts`. */
  logos: jsonb('logos').$type<Logos>().notNull().default({}),
  createdAt: createdAt(),
})

export const accounts = pgTable(
  'id_accounts',
  {
    tenant: tenant(),
    id: text('id').notNull(),
    email: text('email').notNull(),
    emailVerified: boolean('email_verified').notNull().default(false),
    name: text('name'),
    /** Null when they prefer not to share it: see lib/gender.ts. */
    gender: text('gender').$type<Gender>(),
    /** To write about them in English; only with `other`, as the rest have their own. */
    pronouns: text('pronouns'),
    /** The language they prefer, one of lib/languages.ts. */
    locale: text('locale'),
    phoneNumber: text('phone_number'),
    address: jsonb('address').$type<StoredAddress>(),
    residentialAddress: jsonb('residential_address').$type<StoredAddress>(),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.id] }),
    uniqueIndex('id_accounts_email').on(table.tenant, sql`lower(${table.email})`),
  ]
)

export const passkeys = pgTable(
  'id_passkeys',
  {
    tenant: tenant(),
    /** The credential ID, base64url. */
    id: text('id').notNull(),
    accountId: text('account_id').notNull(),
    /** COSE public key, base64url. */
    publicKey: text('public_key').notNull(),
    counter: bigint('counter', { mode: 'number' }).notNull().default(0),
    transports: jsonb('transports').$type<string[]>().notNull().default([]),
    deviceType: text('device_type').notNull(),
    backedUp: boolean('backed_up').notNull(),
    name: text('name').notNull(),
    createdAt: createdAt(),
    lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.id] }),
    // The tenant is part of the reference, so a passkey can only ever
    // belong to an account of its own site.
    foreignKey({
      name: 'id_passkeys_account_fk',
      columns: [table.tenant, table.accountId],
      foreignColumns: [accounts.tenant, accounts.id],
    }).onDelete('cascade'),
    index('id_passkeys_account').on(table.tenant, table.accountId),
  ]
)

/** WebAuthn challenges, each used once. */
export const challenges = pgTable(
  'id_challenges',
  {
    tenant: tenant(),
    id: text('id').notNull(),
    challenge: text('challenge').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.tenant, table.id] })]
)

/** Sign-in emails: a link and a code, both bound to the sign-in that asked. */
export const emailCodes = pgTable(
  'id_email_codes',
  {
    tenant: tenant(),
    /** SHA-256 of the link's token. */
    id: text('id').notNull(),
    email: text('email').notNull(),
    interactionUid: text('interaction_uid').notNull(),
    codeHash: text('code_hash').notNull(),
    attempts: integer('attempts').notNull().default(0),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    consumedAt: timestamp('consumed_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.id] }),
    index('id_email_codes_interaction').on(table.tenant, table.interactionUid, table.createdAt.desc()),
    index('id_email_codes_email').on(table.tenant, sql`lower(${table.email})`, table.createdAt.desc()),
  ]
)

/**
 * Emails asking someone to prove the address their account was made with,
 * whenever they get to it. Each names the account it is for, and only that
 * account, signed in, can use it.
 */
export const emailVerifications = pgTable(
  'id_email_verifications',
  {
    tenant: tenant(),
    /** SHA-256 of the link's token. */
    id: text('id').notNull(),
    accountId: text('account_id').notNull(),
    /** The address it was sent to: no use once the account has another. */
    email: text('email').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.id] }),
    foreignKey({
      name: 'id_email_verifications_account_fk',
      columns: [table.tenant, table.accountId],
      foreignColumns: [accounts.tenant, accounts.id],
    }).onDelete('cascade'),
    index('id_email_verifications_account').on(table.tenant, table.accountId),
    index('id_email_verifications_email').on(table.tenant, sql`lower(${table.email})`, table.createdAt.desc()),
  ]
)

/** oidc-provider's models: sessions, grants, codes, tokens and interactions. */
export const oidc = pgTable(
  'id_oidc',
  {
    tenant: tenant(),
    type: text('type').notNull(),
    id: text('id').notNull(),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
    grantId: text('grant_id'),
    userCode: text('user_code'),
    uid: text('uid'),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.type, table.id] }),
    index('id_oidc_grant').on(table.tenant, table.grantId).where(sql`${table.grantId} is not null`),
    index('id_oidc_uid').on(table.tenant, table.uid).where(sql`${table.uid} is not null`),
    index('id_oidc_user_code').on(table.tenant, table.userCode).where(sql`${table.userCode} is not null`),
    // For sweeping what has expired, whichever tenant it belongs to.
    index('id_oidc_expires').on(table.expiresAt).where(sql`${table.expiresAt} is not null`),
    index('id_oidc_grant_account')
      .on(table.tenant, sql`(${table.payload} ->> 'accountId')`)
      .where(sql`${table.type} = 'Grant'`),
  ]
)

/** Token signing keys (`sig`) and cookie secrets (`cookie`), when not set by environment. */
export const keys = pgTable(
  'id_keys',
  {
    tenant: tenant(),
    kid: text('kid').notNull(),
    use: text('use').$type<'sig' | 'cookie'>().notNull(),
    material: jsonb('material').$type<Record<string, unknown>>().notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.kid] }),
    index('id_keys_use').on(table.tenant, table.use, table.createdAt.desc()),
  ]
)

/**
 * Services that sign in with a tenant's site, enrolled for that tenant
 * alone: `pnpm clients add`. A deployment for one tenant can still enrol
 * them through `FG_ID_SERVICE_*` instead, and a monolith enrols the apps it
 * mounts beside this one by itself.
 */
export const clients = pgTable(
  'id_clients',
  {
    tenant: tenant(),
    /** The OIDC `client_id`. */
    id: text('id').notNull(),
    name: text('name').notNull(),
    /** What it is called in other languages, where that is something else. */
    names: jsonb('names').$type<Names>().notNull().default({}),
    url: text('url'),
    /**
     * SHA-256 digests (base64url) of the secrets it may sign in with, newest
     * first; none for a public client. The secrets themselves are never kept.
     */
    secretHashes: jsonb('secret_hashes').$type<string[]>().notNull().default([]),
    redirectUris: jsonb('redirect_uris').$type<string[]>().notNull(),
    postLogoutRedirectUris: jsonb('post_logout_redirect_uris').$type<string[]>().notNull().default([]),
    /** Scopes whose claims it supplies, and the claims in each. */
    claims: jsonb('claims').$type<Record<string, string[]>>().notNull().default({}),
    claimsEndpoint: text('claims_endpoint'),
    /** Any other client metadata, passed to oidc-provider as is. */
    metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.tenant, table.id] })]
)

/** What the mock email transport sent, for reading locally. */
export const mockMessages = pgTable(
  'id_mock_messages',
  {
    tenant: tenant(),
    id: bigserial('id', { mode: 'number' }).notNull(),
    to: text('to_address').notNull(),
    subject: text('subject').notNull(),
    text: text('text_body').notNull(),
    html: text('html_body').notNull(),
    createdAt: createdAt(),
  },
  (table) => [primaryKey({ columns: [table.tenant, table.id] })]
)

/**
 * Every authorization decision, as Open Policy Agent logs its own, for
 * audits: `@fairgarden/policy`'s decision log, with the tenant it was made
 * for, which the decision's input names.
 */
export const policyDecisions = pgTable(
  'id_policy_decisions',
  {
    tenant: tenant(),
    /** The entry's `decision_id`. */
    id: text('id').notNull(),
    path: text('path').notNull(),
    /** Whose decision it was: `input.user.name`. */
    subject: text('subject'),
    input: jsonb('input'),
    result: jsonb('result'),
    error: text('error'),
    labels: jsonb('labels').$type<Record<string, string>>().notNull(),
    erased: jsonb('erased').$type<string[]>(),
    evaluationNs: bigint('evaluation_ns', { mode: 'number' }).notNull(),
    decidedAt: timestamp('decided_at', { withTimezone: true }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.id] }),
    index('id_policy_decisions_subject').on(table.tenant, table.subject, table.decidedAt.desc()),
    // For forgetting what is past its retention, whichever tenant it belongs to.
    index('id_policy_decisions_decided_at').on(table.decidedAt),
  ]
)

/** Every revision of the organization's policy this service has run, so each decision can be read beside its rules. */
export const policyRevisions = revisionTable('id_policy_revisions')
