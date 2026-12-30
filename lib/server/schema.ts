import { sql } from 'drizzle-orm'
import { deliveredPolicyTable, revisionTable } from '@fairgarden/policy/drizzle'
// Relative, as drizzle-kit resolves no alias; they load nothing else.
/* eslint-disable no-relative-import-paths/no-relative-import-paths */
import type { Logos } from '../brand.ts'
import { GENDERS, type Gender } from '../gender.ts'
import type { Names } from '../names.ts'
import type { TagColor } from '../tag/colors.ts'
/* eslint-enable no-relative-import-paths/no-relative-import-paths */
import {
  bigint,
  bigserial,
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  type AnyPgColumn,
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
 *
 * What has a shape has columns, and what there are several of has rows. JSON
 * is for documents that are somebody else's and only ever read whole: a
 * decision's input and result, and oidc-provider's sign-ins in progress.
 * Columns marked `@deprecated` are JSON the release before this one still
 * reads, in case it is rolled back to; the next release can drop them.
 */

/** The OIDC `address` claim. */
export interface StoredAddress {
  formatted?: string
  street_address?: string
  locality?: string
  region?: string
  postal_code?: string
  country?: string
}

const at = (name: string) => timestamp(name, { withTimezone: true })
const createdAt = () => at('created_at').notNull().defaultNow()

/** One of a fixed set, which the database holds it to. */
const oneOf = (column: AnyPgColumn, values: readonly string[]) =>
  sql`${column} in (${sql.raw(values.map((value) => `'${value}'`).join(', '))})`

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
  /** @deprecated In `tenantNames`. */
  oldNames: jsonb('names').$type<Names>().notNull().default({}),
  /** @deprecated In `logos`. */
  oldLogos: jsonb('logos').$type<Logos>().notNull().default({}),
  createdAt: createdAt(),
})

/** What a tenant is called in other languages, where that is something else. */
export const tenantNames = pgTable(
  'id_tenant_names',
  {
    tenant: tenant().references(() => tenants.tenant, { onDelete: 'cascade' }),
    locale: text('locale').notNull(),
    name: text('name').notNull(),
  },
  (table) => [primaryKey({ columns: [table.tenant, table.locale] })]
)

/**
 * Logos shown instead of the deployment's own, in `brand/`: the site's, and
 * any service's that has one of its own. The files are kept in `storage.ts`,
 * under these names.
 */
export const logos = pgTable(
  'id_logos',
  {
    tenant: tenant().references(() => tenants.tenant, { onDelete: 'cascade' }),
    /** A service's client ID, `id` for this one; null for the whole site's. */
    service: text('service'),
    lightFile: text('light_file').notNull(),
    lightWidth: integer('light_width').notNull(),
    lightHeight: integer('light_height').notNull(),
    /** For dark pages, where the light one does not do. */
    darkFile: text('dark_file'),
    darkWidth: integer('dark_width'),
    darkHeight: integer('dark_height'),
  },
  (table) => [
    unique('id_logos_service').on(table.tenant, table.service).nullsNotDistinct(),
    check('id_logos_dark', sql`num_nulls(${table.darkFile}, ${table.darkWidth}, ${table.darkHeight}) in (0, 3)`),
  ]
)

/**
 * How far along a site that somebody opened with its set-up key is in being
 * set up: see `organization.ts`. One that had accounts before that has none.
 */
export const organizations = pgTable('id_organizations', {
  tenant: text('tenant').primaryKey(),
  /** The account of whoever opened it. */
  openedBy: text('opened_by').notNull(),
  openedAt: at('opened_at').notNull().defaultNow(),
  /** When its members were first invited: until then nobody else can have an account. */
  setUpAt: at('set_up_at'),
})

export const accounts = pgTable(
  'id_accounts',
  {
    tenant: tenant(),
    id: text('id').notNull(),
    email: text('email').notNull(),
    emailVerified: boolean('email_verified').notNull().default(false),
    /**
     * What they are shown by, made of the two names under it and written with
     * them, for the release before this one: it knows this name alone, and
     * tells it to every service. Read only to tell that it changed it: see
     * `namesIn` in accounts.ts.
     */
    shownName: text('name'),
    /** For what is about that name alone. What anybody else sees is `displayNameOf`, in lib/display-name.ts. */
    legalName: text('legal_name'),
    /** What they would rather be called, where they gave one. */
    preferredName: text('preferred_name'),
    /** When the service that keeps the membership first said that they started to join, which is when there is a username for them: see api-usernames.ts. Kept for good, whatever comes of that. */
    joiningSince: at('joining_since'),
    /** The one of their `usernames` in use, while it is right for the name they go by: see `standingOf` in usernames.ts. */
    username: text('username'),
    /** When they said yes to the one in use, which shows their legal name or more of it than what they go by. */
    usernameAgreedAt: at('username_agreed_at'),
    /** The one they would have by that name, where it was taken. */
    usernameTaken: text('username_taken'),
    /** How many names they tried that were taken, in the hour from then: see `MOST_TRIES` in usernames.ts. */
    usernameTries: integer('username_tries').notNull().default(0),
    usernameTriesSince: at('username_tries_since'),
    /** Null when they prefer not to share it: see lib/gender.ts. */
    gender: text('gender').$type<Gender>(),
    /** To write about them in English; only with `other`, as the rest have their own. */
    pronouns: text('pronouns'),
    /** The language they prefer, one of lib/languages.ts. */
    locale: text('locale'),
    phoneNumber: text('phone_number'),
    /**
     * When it passed to whoever proved its address, from somebody who had not:
     * null for one that never did. What anybody had of it before is over.
     */
    passedOnAt: at('passed_on_at'),
    /** When they last signed out everywhere. What was under way then is over as well: see passing.ts. */
    signedOutAt: at('signed_out_at'),
    /** @deprecated In `addresses`. */
    oldAddress: jsonb('address').$type<StoredAddress>(),
    /** @deprecated In `addresses`. */
    oldResidentialAddress: jsonb('residential_address').$type<StoredAddress>(),
    createdAt: createdAt(),
    updatedAt: at('updated_at').notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.id] }),
    uniqueIndex('id_accounts_email').on(table.tenant, sql`lower(${table.email})`),
    unique('id_accounts_username').on(table.tenant, table.username),
    // Taken says why there is none, and a yes is to the one there is.
    check('id_accounts_username_taken', sql`${table.username} is null or ${table.usernameTaken} is null`),
    check('id_accounts_username_agreed', sql`${table.username} is not null or ${table.usernameAgreedAt} is null`),
    check('id_accounts_gender', oneOf(table.gender, GENDERS)),
    check('id_accounts_pronouns', sql`${table.pronouns} is null or ${table.gender} is not distinct from 'other'`),
  ]
)

/**
 * Every username somebody has or had, for as long as their account is there:
 * what each of them was is for whose it is alone, and leads to them for good.
 * See usernames.ts.
 */
export const usernames = pgTable(
  'id_usernames',
  {
    tenant: tenant(),
    username: text('username').notNull(),
    accountId: text('account_id').notNull(),
    /** For one that somebody who checks details gave them: which they would have had by their name, that was taken. */
    insteadOf: text('instead_of'),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.username] }),
    foreignKey({
      name: 'id_usernames_account_fk',
      columns: [table.tenant, table.accountId],
      foreignColumns: [accounts.tenant, accounts.id],
    }).onDelete('cascade'),
    // One of each: another that is given for the same takes the place of the first.
    unique('id_usernames_instead_of').on(table.tenant, table.accountId, table.insteadOf),
  ]
)

/**
 * What every username there ever was on a site looked like, so that none is
 * given out again. This is all that is left of somebody's once their account
 * is gone: not whose it was or when, and made with a key that is not in the
 * database as it is, so nobody can try names against a copy of it.
 */
export const usernameDigests = pgTable(
  'id_username_digests',
  {
    tenant: tenant(),
    digest: text('digest').notNull(),
  },
  (table) => [primaryKey({ columns: [table.tenant, table.digest] })]
)

/** The key each site's `usernameDigests` are made with. It is never another, or they would say nothing. */
export const usernameKeys = pgTable(
  'id_username_keys',
  {
    tenant: tenant().primaryKey(),
    /** A compact JWE, which `FG_ID_SECRET` opens. */
    sealed: text('sealed').notNull(),
    /** Which `FG_ID_SECRET` that is, as `secretId` names them. */
    sealedWith: text('sealed_with').notNull(),
  },
  (table) => [index('id_username_keys_sealed_with').on(table.sealedWith)]
)

/** What an address is for: where someone receives post, or where they live. */
export const ADDRESS_KINDS = ['mailing', 'residential'] as const
export type AddressKind = (typeof ADDRESS_KINDS)[number]

/** Someone's addresses, at most one of each kind, and none that says nothing. */
export const addresses = pgTable(
  'id_addresses',
  {
    tenant: tenant(),
    accountId: text('account_id').notNull(),
    kind: text('kind').$type<AddressKind>().notNull(),
    /** Every line before the locality. */
    streetAddress: text('street_address'),
    locality: text('locality'),
    region: text('region'),
    postalCode: text('postal_code'),
    country: text('country'),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.accountId, table.kind] }),
    foreignKey({
      name: 'id_addresses_account_fk',
      columns: [table.tenant, table.accountId],
      foreignColumns: [accounts.tenant, accounts.id],
    }).onDelete('cascade'),
    check('id_addresses_kind', oneOf(table.kind, ADDRESS_KINDS)),
    check(
      'id_addresses_something',
      sql`num_nonnulls(${table.streetAddress}, ${table.locality}, ${table.region}, ${table.postalCode}, ${table.country}) > 0`
    ),
  ]
)

/** What of somebody's says where to reach them. */
export const CONTACT_DETAILS = ['email', 'mailing_address', 'residential_address'] as const
export type ContactDetail = (typeof CONTACT_DETAILS)[number]

/**
 * When something was last sent to somebody, for which service, and by which of
 * their addresses. The service that delivers it is told that address without
 * asking them, so this is for them to see. Not what it was, nor each one: see
 * contacts.ts.
 */
export const contactUses = pgTable(
  'id_contact_uses',
  {
    tenant: tenant(),
    accountId: text('account_id').notNull(),
    /** Whose it was: a service's client ID, which may be gone by now. */
    service: text('service').notNull(),
    detail: text('detail').$type<ContactDetail>().notNull(),
    lastAt: at('last_at').notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.accountId, table.service, table.detail] }),
    foreignKey({
      name: 'id_contact_uses_account_fk',
      columns: [table.tenant, table.accountId],
      foreignColumns: [accounts.tenant, accounts.id],
    }).onDelete('cascade'),
    check('id_contact_uses_detail', oneOf(table.detail, CONTACT_DETAILS)),
  ]
)

/** What of somebody's a person can check. An email address has its own way: `emailVerified`. */
export const VERIFIED_DETAILS = ['legal_name', 'preferred_name', 'mailing_address', 'residential_address'] as const
export type VerifiedDetail = (typeof VERIFIED_DETAILS)[number]
/** What it was checked against, or by whom: `other` is told in words. */
export const VERIFICATION_METHODS = ['letter', 'official_mail', 'identity_document', 'voided_check', 'payment', 'in_use', 'in_person', 'other'] as const
export type VerificationMethod = (typeof VERIFICATION_METHODS)[number]
/**
 * What shows that each is right. A letter goes to where they get their mail,
 * with a word in it for them to tell back; where they live is on their
 * license, or on something official that came to them there. Nothing on paper
 * has a preferred name: people call them it, or they say so.
 */
export const METHODS_OF: Record<VerifiedDetail, readonly VerificationMethod[]> = {
  legal_name: ['identity_document', 'voided_check', 'payment', 'other'],
  preferred_name: ['in_use', 'in_person', 'other'],
  mailing_address: ['letter', 'other'],
  residential_address: ['identity_document', 'official_mail', 'other'],
}

/**
 * Each of somebody's details that a person checked, last: how, and nothing of
 * what they were shown, not a number or a picture. Whether it is verified now
 * is worked out from the digest: see verifications.ts.
 */
export const verifications = pgTable(
  'id_verifications',
  {
    tenant: tenant(),
    accountId: text('account_id').notNull(),
    detail: text('detail').$type<VerifiedDetail>().notNull(),
    method: text('method').$type<VerificationMethod>().notNull(),
    /** Which other way it was, in the words of whoever checked it: for whose detail it is to read, for as long as this is here. */
    methodSaid: text('method_said'),
    /** The account of whoever checked it, which may be gone by now. */
    verifiedBy: text('verified_by').notNull(),
    verifiedAt: at('verified_at').notNull().defaultNow(),
    /** Of the detail as it was checked: a compact JWE, which `FG_ID_SECRET` opens. */
    digest: text('digest').notNull(),
    /** Which `FG_ID_SECRET` that is, as `secretId` names them. */
    sealedWith: text('sealed_with').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.accountId, table.detail] }),
    foreignKey({
      name: 'id_verifications_account_fk',
      columns: [table.tenant, table.accountId],
      foreignColumns: [accounts.tenant, accounts.id],
    }).onDelete('cascade'),
    index('id_verifications_sealed_with').on(table.sealedWith),
    check('id_verifications_detail', oneOf(table.detail, VERIFIED_DETAILS)),
    check('id_verifications_method', oneOf(table.method, VERIFICATION_METHODS)),
    check('id_verifications_method_said', sql`${table.methodSaid} is null or ${table.method} = 'other'`),
  ]
)

/** What somebody can ask others about: each of those, and a username where the one their name makes is taken. */
export const ASKED_DETAILS = [...VERIFIED_DETAILS, 'username'] as const
export type AskedDetail = (typeof ASKED_DETAILS)[number]
/** What somebody can ask of a detail: that it is checked as it is, or, of a locked one, that it is changed. */
export const REQUEST_KINDS = ['check', 'change'] as const
export type RequestKind = (typeof REQUEST_KINDS)[number]
/** What was done about it: a check that did not settle it was turned down, and a change that was not made refused. A username was given, or that was turned down. */
export const REQUEST_OUTCOMES = ['verified', 'corrected', 'accepted', 'turned_down', 'refused', 'given'] as const
export type RequestOutcome = (typeof REQUEST_OUTCOMES)[number]

/**
 * What somebody asked of each of their details, last: see checks.ts. While it
 * waits, one that asks for a change has what the detail would be, or nothing
 * where it is to be taken away. Once it is decided only that is left, for
 * whoever decided it to lock the detail after all, and no value.
 */
export const detailRequests = pgTable(
  'id_detail_requests',
  {
    tenant: tenant(),
    /** Random: whoever has it is asked all the same whether they may open it. */
    id: text('id').notNull(),
    accountId: text('account_id').notNull(),
    detail: text('detail').$type<AskedDetail>().notNull(),
    kind: text('kind').$type<RequestKind>().notNull(),
    askedAt: at('asked_at').notNull().defaultNow(),
    /** What it would be: a name, or the parts of an address. */
    name: text('name'),
    streetAddress: text('street_address'),
    locality: text('locality'),
    region: text('region'),
    postalCode: text('postal_code'),
    country: text('country'),
    decidedAt: at('decided_at'),
    /** The account of whoever decided it, which may be gone by now. */
    decidedBy: text('decided_by'),
    outcome: text('outcome').$type<RequestOutcome>(),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.id] }),
    foreignKey({
      name: 'id_detail_requests_account_fk',
      columns: [table.tenant, table.accountId],
      foreignColumns: [accounts.tenant, accounts.id],
    }).onDelete('cascade'),
    unique('id_detail_requests_detail').on(table.tenant, table.accountId, table.detail),
    index('id_detail_requests_waiting').on(table.tenant, table.askedAt, table.id).where(sql`${table.decidedAt} is null`),
    check('id_detail_requests_of', oneOf(table.detail, ASKED_DETAILS)),
    check('id_detail_requests_kind', oneOf(table.kind, REQUEST_KINDS)),
    check('id_detail_requests_outcome', oneOf(table.outcome, REQUEST_OUTCOMES)),
    check('id_detail_requests_decided', sql`num_nonnulls(${table.decidedAt}, ${table.decidedBy}, ${table.outcome}) in (0, 3)`),
    // Kept only while it waits, and only by one that asks for a change.
    check(
      'id_detail_requests_proposed',
      sql`(${table.kind} = 'change' and ${table.decidedAt} is null) or num_nonnulls(${table.name}, ${table.streetAddress}, ${table.locality}, ${table.region}, ${table.postalCode}, ${table.country}) = 0`
    ),
  ]
)

/** Details that whose they are cannot change by themselves: a change is asked for, and what is there stays until somebody accepts it. */
export const detailLocks = pgTable(
  'id_detail_locks',
  {
    tenant: tenant(),
    /** Of the account and the detail, whenever it is locked, and says neither: what whoever may unlock it knows it by. See `lockNameOf` in checks.ts. */
    id: text('id').notNull(),
    accountId: text('account_id').notNull(),
    detail: text('detail').$type<VerifiedDetail>().notNull(),
    /** Whether that is as it is on their name tag, checked or not. */
    onNameTag: boolean('on_name_tag').notNull().default(false),
    /** The account of whoever locked it, which may be gone by now. */
    lockedBy: text('locked_by').notNull(),
    lockedAt: at('locked_at').notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.accountId, table.detail] }),
    unique('id_detail_locks_id').on(table.tenant, table.id),
    index('id_detail_locks_since').on(table.tenant, table.lockedAt, table.id),
    foreignKey({
      name: 'id_detail_locks_account_fk',
      columns: [table.tenant, table.accountId],
      foreignColumns: [accounts.tenant, accounts.id],
    }).onDelete('cascade'),
    check('id_detail_locks_detail', oneOf(table.detail, VERIFIED_DETAILS)),
  ]
)

/** What somebody else can do to a detail. */
export const DETAIL_ACTS = [...REQUEST_OUTCOMES, 'locked', 'unlocked'] as const
export type DetailAct = (typeof DETAIL_ACTS)[number]

/** What was done to somebody's details by somebody else, for as long as the account is there: which, what, when and by whom, and never what it read. */
export const detailEvents = pgTable(
  'id_detail_events',
  {
    tenant: tenant(),
    id: text('id').notNull(),
    accountId: text('account_id').notNull(),
    detail: text('detail').$type<AskedDetail>().notNull(),
    act: text('act').$type<DetailAct>().notNull(),
    /** The account of whoever did it, which may be gone by now. */
    doneBy: text('done_by').notNull(),
    /** Why it was turned down, refused or unlocked, in the words of whoever did. */
    reason: text('reason'),
    /** Of the transaction: what was done in one act, and the request it answered, have one time. */
    doneAt: at('done_at').notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.id] }),
    foreignKey({
      name: 'id_detail_events_account_fk',
      columns: [table.tenant, table.accountId],
      foreignColumns: [accounts.tenant, accounts.id],
    }).onDelete('cascade'),
    index('id_detail_events_account').on(table.tenant, table.accountId, table.doneAt.desc()),
    check('id_detail_events_detail', oneOf(table.detail, ASKED_DETAILS)),
    check('id_detail_events_act', oneOf(table.act, DETAIL_ACTS)),
    check('id_detail_events_reason', sql`${table.reason} is null or ${table.act} in ('turned_down', 'refused', 'unlocked')`),
  ]
)

/** How somebody came to a position: elected or put in a vacancy by a meeting, written down here by hand, or from the start. */
export const TOOK_OFFICE = ['elected', 'filled', 'given', 'founding'] as const
export type TookOffice = (typeof TOOK_OFFICE)[number]
/** How they came to hold it no more. */
export const LEFT_OFFICE = ['term_over', 'resigned', 'removed'] as const
export type LeftOffice = (typeof LEFT_OFFICE)[number]

/**
 * What a site's positions go by, besides who holds them: see positions.ts. A
 * site has none until the first of these.
 */
export const positionSites = pgTable('id_position_sites', {
  tenant: tenant().primaryKey(),
  /** When the service that keeps the membership handed over who held what before there was any of this: once, ever. */
  foundedAt: at('founded_at'),
  /** When a meeting's first result came, from which on an elected position is not changed by hand. Null as well where whoever runs the site said that it holds its meetings otherwise. */
  meetingsSince: at('meetings_since'),
})

/**
 * Every position that the organization's documents ever had, by the name each
 * went by there: two that they had at once are two, whatever they are called.
 * So one that goes by another name in them by now is told from one that they
 * have no more.
 */
export const positionNames = pgTable(
  'id_position_names',
  {
    tenant: tenant(),
    id: text('id').notNull(),
    /** What it was called as it was last read. */
    title: text('title').notNull(),
    /** Whether they had it then. */
    isSaid: boolean('is_said').notNull(),
    /** The name it goes by now, where that is another. */
    goesBy: text('goes_by'),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.id] }),
    check('id_position_names_goes_by', sql`${table.goesBy} is null or (not ${table.isSaid} and ${table.goesBy} <> ${table.id})`),
  ]
)

/** What meetings decided of who holds which position, as the service that keeps those told it last: each with whatever corrected it. */
export const electionResults = pgTable(
  'id_election_results',
  {
    tenant: tenant(),
    /** Which decision it was, as that service has it. */
    uid: text('uid').notNull(),
    /** Counts up with each correction. */
    revision: integer('revision').notNull(),
    position: text('position').notNull(),
    /** What it was called then. */
    title: text('title').notNull(),
    /** Whose meeting it was: `membership`, or `committee:tools`. */
    body: text('body').notNull(),
    meeting: text('meeting').notNull(),
    heldOn: date('held_on').notNull(),
    /** Where its minutes are. */
    url: text('url').notNull(),
    /** Whether the organization's documents had one hold it at a time as this was told, whatever they say by now. Not where they didn't say. */
    oneSeat: boolean('one_seat').notNull().default(false),
    /** When it was first told, and when last. */
    toldAt: at('told_at').notNull().defaultNow(),
    correctedAt: at('corrected_at'),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.uid] }),
    index('id_election_results_position').on(table.tenant, table.position, table.heldOn),
    check('id_election_results_revision', sql`${table.revision} > 0`),
  ]
)

/** Whom such a decision had leave a position. */
export const electionLeavers = pgTable(
  'id_election_leavers',
  {
    tenant: tenant(),
    uid: text('uid').notNull(),
    accountId: text('account_id').notNull(),
    how: text('how').$type<LeftOffice>().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.uid, table.accountId] }),
    foreignKey({
      name: 'id_election_leavers_result_fk',
      columns: [table.tenant, table.uid],
      foreignColumns: [electionResults.tenant, electionResults.uid],
    }).onDelete('cascade'),
    foreignKey({
      name: 'id_election_leavers_account_fk',
      columns: [table.tenant, table.accountId],
      foreignColumns: [accounts.tenant, accounts.id],
    }).onDelete('cascade'),
    check('id_election_leavers_how', oneOf(table.how, LEFT_OFFICE)),
  ]
)

/**
 * Who holds what is written down by whoever holds certain positions, as the
 * organization's documents say. `all` is that somebody was let write down who
 * holds every position there was, by what they held, and `some` that it was
 * some of them. `before` is every one as well, until somebody else was by
 * other documents. The documents say another thing tomorrow, and this is what
 * is left of what they said.
 */
export const KEEPS = ['all', 'some', 'before'] as const
export type Keeps = (typeof KEEPS)[number]

/**
 * Each time a position was held: from when until when, how that began and how
 * it ended. Kept for good, since it is the organization's history. Who it was
 * is in `positionHolders`, and is gone with their account.
 */
export const positionsHeld = pgTable(
  'id_positions_held',
  {
    tenant: tenant(),
    id: text('id').notNull(),
    /** Which, by the name the organization's documents have for it: `secretary`. */
    position: text('position').notNull(),
    /** What it was called as they came to it. */
    title: text('title').notNull(),
    /** From which day. Null where nobody said. */
    startsOn: date('starts_on'),
    /** When their term is over, as far as that is known. Nobody loses it by that day alone. */
    endsOn: date('ends_on'),
    how: text('how').$type<TookOffice>().notNull(),
    /** By which result. */
    resultUid: text('result_uid'),
    /** The account of whoever wrote it down here, which may be gone by now. Null too where whoever runs the site did. */
    givenBy: text('given_by'),
    givenAt: at('given_at').notNull().defaultNow(),
    /** From which day they hold it no more. */
    leftOn: date('left_on'),
    leftHow: text('left_how').$type<LeftOffice>(),
    leftResultUid: text('left_result_uid'),
    endedBy: text('ended_by'),
    endedAt: at('ended_at'),
    /** From which day it was to be over by what somebody wrote down here, how, and who did and when: for where a result then had it over sooner, and is taken back. */
    settledOn: date('settled_on'),
    settledHow: text('settled_how').$type<LeftOffice>(),
    settledBy: text('settled_by'),
    settledAt: at('settled_at'),
    /** What whoever has it was seen to be let do by it, as a member in good standing. Null where nobody ever saw that they were let do anything. */
    keeps: text('keeps').$type<Keeps>(),
    /** When a correction said that this never was. */
    takenBackAt: at('taken_back_at'),
    /** The next day on which somebody holds it, or no more, that the services are yet to be told of. */
    tellOn: date('tell_on'),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.id] }),
    foreignKey({
      name: 'id_positions_held_result_fk',
      columns: [table.tenant, table.resultUid],
      foreignColumns: [electionResults.tenant, electionResults.uid],
    }),
    foreignKey({
      name: 'id_positions_held_left_fk',
      columns: [table.tenant, table.leftResultUid],
      foreignColumns: [electionResults.tenant, electionResults.uid],
    }),
    index('id_positions_held_position').on(table.tenant, table.position),
    index('id_positions_held_tell').on(table.tenant, table.tellOn).where(sql`${table.tellOn} is not null`),
    check('id_positions_held_how', oneOf(table.how, TOOK_OFFICE)),
    check('id_positions_held_left_how', oneOf(table.leftHow, LEFT_OFFICE)),
    // A meeting's are by its result, and no other is.
    check('id_positions_held_result', sql`(${table.how} in ('elected', 'filled')) = (${table.resultUid} is not null)`),
    check('id_positions_held_left', sql`num_nonnulls(${table.leftOn}, ${table.leftHow}, ${table.endedAt}) in (0, 3)`),
    check('id_positions_held_keeps', oneOf(table.keeps, KEEPS)),
    check('id_positions_held_settled_how', oneOf(table.settledHow, LEFT_OFFICE)),
    check('id_positions_held_settled', sql`num_nonnulls(${table.settledOn}, ${table.settledHow}, ${table.settledAt}) in (0, 3)`),
  ]
)

/** Whose each of those is or was, as long as their account is there and theirs. */
export const positionHolders = pgTable(
  'id_position_holders',
  {
    tenant: tenant(),
    heldId: text('held_id').notNull(),
    accountId: text('account_id').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.heldId] }),
    foreignKey({
      name: 'id_position_holders_held_fk',
      columns: [table.tenant, table.heldId],
      foreignColumns: [positionsHeld.tenant, positionsHeld.id],
    }).onDelete('cascade'),
    foreignKey({
      name: 'id_position_holders_account_fk',
      columns: [table.tenant, table.accountId],
      foreignColumns: [accounts.tenant, accounts.id],
    }).onDelete('cascade'),
    index('id_position_holders_account').on(table.tenant, table.accountId),
  ]
)

/** Positions from the start that are for whoever has an address, until somebody proves that it is theirs. */
export const positionsWaiting = pgTable(
  'id_positions_waiting',
  {
    tenant: tenant(),
    id: text('id').notNull(),
    /** As `normalizeEmail` has it. */
    email: text('email').notNull(),
    position: text('position').notNull(),
    title: text('title').notNull(),
    startsOn: date('starts_on'),
    endsOn: date('ends_on'),
    createdAt: createdAt(),
  },
  (table) => [primaryKey({ columns: [table.tenant, table.id] }), uniqueIndex('id_positions_waiting_email').on(table.tenant, sql`lower(${table.email})`, table.position)]
)

/** What name tags are made for: plastic cards in a printer's tray, pictures of their sides for another program, or paper, to fold or on sheets. */
export const TAG_MEDIA = ['tray', 'pictures', 'fold', 'sheets'] as const
export type TagMedium = (typeof TAG_MEDIA)[number]
/** A plastic card, or larger, to wear around the neck. */
export const TAG_SIZES = ['card', 'neck'] as const
export type StoredTagSize = (typeof TAG_SIZES)[number]
/** As the organization's documents name them. */
export const STORED_TAG_COLORS = ['white', 'blue', 'green', 'yellow', 'orange', 'red', 'purple'] as const satisfies readonly Lowercase<TagColor>[]
export type StoredTagColor = (typeof STORED_TAG_COLORS)[number]

/** Name tags that were made at once: by whom, when and for what. See name-tags.ts. */
export const nameTagBatches = pgTable(
  'id_name_tag_batches',
  {
    tenant: tenant(),
    /** Random, and made by the page that asks for them: sent twice, they are made once. */
    id: text('id').notNull(),
    /** The account of whoever made them, which may be gone by now. */
    madeBy: text('made_by').notNull(),
    madeAt: at('made_at').notNull().defaultNow(),
    medium: text('medium').$type<TagMedium>().notNull(),
    /** Which tray, by its name in lib/tag/trays.ts, or `own`. */
    tray: text('tray'),
    size: text('size').$type<StoredTagSize>().notNull(),
    /** Whether they say since when each is a member. */
    withSince: boolean('with_since').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.id] }),
    index('id_name_tag_batches_made').on(table.tenant, table.madeAt.desc()),
    check('id_name_tag_batches_medium', oneOf(table.medium, TAG_MEDIA)),
    check('id_name_tag_batches_size', oneOf(table.size, TAG_SIZES)),
    check('id_name_tag_batches_tray', sql`(${table.tray} is not null) = (${table.medium} = 'tray')`),
    // A tray and a program that prints cards have them in one size.
    check('id_name_tag_batches_card', sql`${table.size} = 'card' or ${table.medium} in ('fold', 'sheets')`),
  ]
)

/** One name tag, as it was made: what it says, whatever has changed since. */
export const nameTags = pgTable(
  'id_name_tags',
  {
    tenant: tenant(),
    batchId: text('batch_id').notNull(),
    accountId: text('account_id').notNull(),
    /** Where it is among those made with it, from 0. */
    place: integer('place').notNull(),
    name: text('name').notNull(),
    username: text('username').notNull(),
    /** Where its code leads. */
    address: text('address').notNull(),
    /** Since when they are a member, where the tag says so. */
    memberSince: at('member_since'),
    /** When its address was last written to the chip in it. */
    chipWrittenAt: at('chip_written_at'),
    /** White where nobody said another, as those from before there were any are. */
    color: text('color').$type<StoredTagColor>().notNull().default('white'),
    /** The position or committee it has that color for, in the words it says it with; none for white, or for a color that every member has. */
    role: text('role'),
  },
  (table) => [
    check('id_name_tags_color', oneOf(table.color, STORED_TAG_COLORS)),
    check('id_name_tags_role', sql`${table.role} is null or ${table.color} <> 'white'`),
    primaryKey({ columns: [table.tenant, table.batchId, table.accountId] }),
    foreignKey({
      name: 'id_name_tags_batch_fk',
      columns: [table.tenant, table.batchId],
      foreignColumns: [nameTagBatches.tenant, nameTagBatches.id],
    }).onDelete('cascade'),
    foreignKey({
      name: 'id_name_tags_account_fk',
      columns: [table.tenant, table.accountId],
      foreignColumns: [accounts.tenant, accounts.id],
    }).onDelete('cascade'),
    index('id_name_tags_account').on(table.tenant, table.accountId),
  ]
)

/**
 * What a site keeps of each tray that it prints on: how far everything is
 * moved, and for one of its own, how that is laid out. No row is a tray as it
 * is in lib/tag/trays.ts, with nothing moved.
 */
export const nameTagTrays = pgTable(
  'id_name_tag_trays',
  {
    tenant: tenant(),
    tray: text('tray').notNull(),
    /** To the right and down, or less than nothing, in quarters of a millimeter. */
    moveRight: integer('move_right').notNull().default(0),
    moveDown: integer('move_down').notNull().default(0),
    /** Of one of its own: the paper it counts as, in thousandths of a millimeter. */
    paperWidth: integer('paper_width'),
    paperHeight: integer('paper_height'),
    /** Whether its cards lie on their side, with the top edge to the left. */
    upright: boolean('upright'),
    /** Whether it was measured in inches, to be shown in them. */
    inInches: boolean('in_inches'),
    updatedAt: at('updated_at').notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.tray] }),
    check('id_name_tag_trays_own', sql`num_nonnulls(${table.paperWidth}, ${table.paperHeight}, ${table.upright}, ${table.inInches}) = case when ${table.tray} = 'own' then 4 else 0 end`),
  ]
)

/** Where each card lies in a tray of a site's own, in thousandths of a millimeter from the left and the top of its paper. */
export const nameTagTrayCards = pgTable(
  'id_name_tag_tray_cards',
  {
    tenant: tenant(),
    tray: text('tray').notNull(),
    place: integer('place').notNull(),
    fromLeft: integer('from_left').notNull(),
    fromTop: integer('from_top').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.tray, table.place] }),
    foreignKey({
      name: 'id_name_tag_tray_cards_tray_fk',
      columns: [table.tenant, table.tray],
      foreignColumns: [nameTagTrays.tenant, nameTagTrays.tray],
    }).onDelete('cascade'),
  ]
)

/** How a browser says it can reach an authenticator: WebAuthn's own list. */
export const TRANSPORTS = ['ble', 'cable', 'hybrid', 'internal', 'nfc', 'smart-card', 'usb'] as const
export type Transport = (typeof TRANSPORTS)[number]

export const passkeys = pgTable(
  'id_passkeys',
  {
    tenant: tenant(),
    /** The credential ID, base64url. */
    id: text('id').notNull(),
    accountId: text('account_id').notNull(),
    /**
     * The domain it was made on, the only one it works on: a copy of the
     * database elsewhere, as staging may have, has it and cannot use it. Null
     * for one made before this was kept, until it is next used.
     */
    rpId: text('rp_id'),
    /** COSE public key, base64url. */
    publicKey: text('public_key').notNull(),
    counter: bigint('counter', { mode: 'number' }).notNull().default(0),
    transports: text('authenticator_transports').array().$type<Transport[]>().notNull().default(sql`'{}'`),
    /** @deprecated In `transports`. */
    oldTransports: jsonb('transports').$type<string[]>().notNull().default([]),
    deviceType: text('device_type').$type<'singleDevice' | 'multiDevice'>().notNull(),
    backedUp: boolean('backed_up').notNull(),
    name: text('name').notNull(),
    createdAt: createdAt(),
    lastUsedAt: at('last_used_at'),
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
    check('id_passkeys_device_type', oneOf(table.deviceType, ['singleDevice', 'multiDevice'])),
    check(
      'id_passkeys_transports',
      sql`${table.transports} <@ ${sql.raw(`array[${TRANSPORTS.map((name) => `'${name}'`).join(', ')}]::text[]`)}`
    ),
  ]
)

/** WebAuthn challenges, each used once. */
export const challenges = pgTable(
  'id_challenges',
  {
    tenant: tenant(),
    id: text('id').notNull(),
    challenge: text('challenge').notNull(),
    expiresAt: at('expires_at').notNull(),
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
    expiresAt: at('expires_at').notNull(),
    consumedAt: at('consumed_at'),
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
    expiresAt: at('expires_at').notNull(),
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

/**
 * @deprecated oidc-provider's models as JSON, all in one table. Each has a
 * table of its own below.
 */
export const oldOidc = pgTable(
  'id_oidc',
  {
    tenant: tenant(),
    type: text('type').notNull(),
    id: text('id').notNull(),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
    grantId: text('grant_id'),
    userCode: text('user_code'),
    uid: text('uid'),
    expiresAt: at('expires_at'),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.type, table.id] }),
    index('id_oidc_grant').on(table.tenant, table.grantId).where(sql`${table.grantId} is not null`),
    index('id_oidc_uid').on(table.tenant, table.uid).where(sql`${table.uid} is not null`),
    index('id_oidc_user_code').on(table.tenant, table.userCode).where(sql`${table.userCode} is not null`),
    index('id_oidc_expires').on(table.expiresAt).where(sql`${table.expiresAt} is not null`),
    index('id_oidc_grant_account')
      .on(table.tenant, sql`(${table.payload} ->> 'accountId')`)
      .where(sql`${table.type} = 'Grant'`),
  ]
)

/**
 * What oidc-provider keeps, one table for each of its models that is used
 * here; `adapter.ts` says which of a model's fields is which column.
 *
 * Whatever signs someone in by being known — a session's cookie, a code, a
 * token, a pushed request — is kept as a digest alone, as the emailed codes
 * are, so reading the database signs nobody in. A `client_id` refers to no
 * table: a service the environment or a monolith enrols has no row.
 */
const issued = () => ({ issuedAt: at('issued_at').notNull(), expiresAt: at('expires_at').notNull() })

/** Someone's browser, signed in or not yet. */
export const sessions = pgTable(
  'id_sessions',
  {
    tenant: tenant(),
    /** SHA-256 of the cookie's value, which changes as they sign in or out; `uid` does not. */
    id: text('id').notNull(),
    uid: text('uid').notNull(),
    accountId: text('account_id'),
    signedInAt: at('signed_in_at'),
    /** How they proved who they are: RFC 8176's names. */
    amr: text('amr').array(),
    /** Ends with the browser's own. */
    transient: boolean('transient').notNull().default(false),
    /** While "Sign out?" is being asked: what proves the answer is theirs, who asked, and where to go after. */
    logoutSecret: text('logout_secret'),
    logoutClientId: text('logout_client_id'),
    logoutState: text('logout_state'),
    logoutRedirectUri: text('logout_redirect_uri'),
    ...issued(),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.id] }),
    unique('id_sessions_uid').on(table.tenant, table.uid),
    foreignKey({
      name: 'id_sessions_account_fk',
      columns: [table.tenant, table.accountId],
      foreignColumns: [accounts.tenant, accounts.id],
    }).onDelete('cascade'),
    index('id_sessions_account').on(table.tenant, table.accountId),
    index('id_sessions_expires').on(table.expiresAt),
  ]
)

/** What someone lets a service have: who, which, and scope by scope below. */
export const grants = pgTable(
  'id_grants',
  {
    tenant: tenant(),
    id: text('id').notNull(),
    accountId: text('account_id').notNull(),
    clientId: text('client_id').notNull(),
    ...issued(),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.id] }),
    foreignKey({
      name: 'id_grants_account_fk',
      columns: [table.tenant, table.accountId],
      foreignColumns: [accounts.tenant, accounts.id],
    }).onDelete('cascade'),
    index('id_grants_account').on(table.tenant, table.accountId, table.clientId, table.issuedAt.desc()),
    index('id_grants_expires').on(table.expiresAt),
  ]
)

/** The answer to each scope a service asked for. */
export const grantScopes = pgTable(
  'id_grant_scopes',
  {
    tenant: tenant(),
    grantId: text('grant_id').notNull(),
    scope: text('scope').notNull(),
    /** False when they refused, so they are not asked again. */
    granted: boolean('granted').notNull(),
  },
  (table) => [primaryKey({ columns: [table.tenant, table.grantId, table.scope] }), ofGrant('id_grant_scopes', table)]
)

/** Part of a grant, and gone with it: revoking a service's access is one delete. */
function ofGrant(name: string, table: { tenant: AnyPgColumn; grantId: AnyPgColumn }) {
  return foreignKey({
    name: `${name}_grant_fk`,
    columns: [table.tenant, table.grantId],
    foreignColumns: [grants.tenant, grants.id],
  }).onDelete('cascade')
}

/** The services a session has signed in to, and by which grant. */
export const sessionClients = pgTable(
  'id_session_clients',
  {
    tenant: tenant(),
    sessionId: text('session_id').notNull(),
    clientId: text('client_id').notNull(),
    /** The `sid` the service knows the session by. */
    sid: text('sid'),
    grantId: text('grant_id'),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.sessionId, table.clientId] }),
    foreignKey({
      name: 'id_session_clients_session_fk',
      columns: [table.tenant, table.sessionId],
      foreignColumns: [sessions.tenant, sessions.id],
    })
      .onDelete('cascade')
      // It goes on under another as somebody signs in: see `Sessions` in adapter.ts.
      .onUpdate('cascade'),
    ofGrant('id_session_clients', table),
    index('id_session_clients_grant').on(table.tenant, table.grantId),
  ]
)

/**
 * What a code and the tokens it is exchanged for have in common. Whose they
 * are and which service's is the grant's to say, so is not said again.
 */
const underGrant = () => ({
  tenant: tenant(),
  /** SHA-256 of its value. */
  id: text('id').notNull(),
  grantId: text('grant_id').notNull(),
  scopes: text('scopes').array().notNull(),
  /** The session it was issued in, by its `uid`, and whether it ends with it. */
  sessionUid: text('session_uid'),
  expiresWithSession: boolean('expires_with_session').notNull().default(false),
  sid: text('sid'),
  ...issued(),
})

export const authorizationCodes = pgTable(
  'id_authorization_codes',
  {
    ...underGrant(),
    redirectUri: text('redirect_uri').notNull(),
    /** PKCE, by `S256`, the one method there is. */
    codeChallenge: text('code_challenge').notNull(),
    nonce: text('nonce'),
    signedInAt: at('signed_in_at'),
    amr: text('amr').array(),
    /** The thumbprint of the one key it may be exchanged with, if the service said. */
    dpopJkt: text('dpop_jkt'),
    consumedAt: at('consumed_at'),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.id] }),
    ofGrant('id_authorization_codes', table),
    index('id_authorization_codes_grant').on(table.tenant, table.grantId),
    index('id_authorization_codes_expires').on(table.expiresAt),
  ]
)

export const accessTokens = pgTable(
  'id_access_tokens',
  {
    ...underGrant(),
    /** The thumbprint of the one key it may be used with: DPoP. */
    jkt: text('jkt'),
    /** The grant types it came by, as oidc-provider chains them. */
    grantTypes: text('grant_types').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.id] }),
    ofGrant('id_access_tokens', table),
    index('id_access_tokens_grant').on(table.tenant, table.grantId),
    index('id_access_tokens_expires').on(table.expiresAt),
  ]
)

export const refreshTokens = pgTable(
  'id_refresh_tokens',
  {
    ...underGrant(),
    jkt: text('jkt'),
    grantTypes: text('grant_types').notNull(),
    nonce: text('nonce'),
    signedInAt: at('signed_in_at'),
    amr: text('amr').array(),
    /** When the first of its line was issued, and how many have replaced one another since. */
    firstIssuedAt: at('first_issued_at').notNull(),
    rotations: integer('rotations').notNull().default(0),
    consumedAt: at('consumed_at'),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.id] }),
    ofGrant('id_refresh_tokens', table),
    index('id_refresh_tokens_grant').on(table.tenant, table.grantId),
    index('id_refresh_tokens_expires').on(table.expiresAt),
  ]
)

/** What services are told of somebody, as `@fairgarden/policy/signals` has it. */
export const SIGNAL_KINDS = ['sessions-ended', 'sign-in-ended', 'claims-changed'] as const
export type SignalKind = (typeof SIGNAL_KINDS)[number]

/**
 * What each service has yet to be told: see signals.ts. Written with what it is
 * about, and gone once the service has taken it. It names claims and has none of
 * their values, which are read as it is sent.
 *
 * It refers to no account, as one that is gone is still to be told of; and to
 * no service, as nothing here does.
 */
export const signals = pgTable(
  'id_signals',
  {
    tenant: tenant(),
    accountId: text('account_id').notNull(),
    clientId: text('client_id').notNull(),
    kind: text('kind').$type<SignalKind>().notNull(),
    /** Which sign-in is over, as that service knows it. Empty for what is about all of them. */
    sid: text('sid').notNull().default(''),
    /** Which claims changed, by their names. */
    claims: text('claims').array().notNull().default(sql`'{}'::text[]`),
    /** And which scopes were taken back, another service's as well: what those come to is known where that is. */
    scopes: text('scopes').array().notNull().default(sql`'{}'::text[]`),
    /** The event's own ID: another once more is to be told, so that taking the one is not taking the other. */
    jti: text('jti').notNull(),
    /** When the last of it was written. */
    changedAt: at('changed_at').notNull(),
    /** When the event says that it happened: from the first time it is sent, and the same each time after. */
    happenedAt: at('happened_at'),
    attempts: integer('attempts').notNull().default(0),
    nextAt: at('next_at').notNull(),
    /** When it is given up. */
    expiresAt: at('expires_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.accountId, table.clientId, table.kind, table.sid] }),
    check('id_signals_kind', oneOf(table.kind, SIGNAL_KINDS)),
    check('id_signals_sid', sql`(${table.sid} <> '') = (${table.kind} = 'sign-in-ended')`),
    check('id_signals_claims', sql`(cardinality(${table.claims}) + cardinality(${table.scopes}) > 0) = (${table.kind} = 'claims-changed')`),
    index('id_signals_next').on(table.tenant, table.nextAt),
    index('id_signals_expires').on(table.expiresAt),
  ]
)

/** Authorization requests a service sent ahead (RFC 9126), each to be used once. */
export const pushedRequests = pgTable(
  'id_pushed_requests',
  {
    tenant: tenant(),
    /** SHA-256 of what its `request_uri` ends in. */
    id: text('id').notNull(),
    /** The request, as a JWT. */
    request: text('request').notNull(),
    /** The service proved who it is when it sent it. */
    trusted: boolean('trusted').notNull(),
    dpopJkt: text('dpop_jkt'),
    consumedAt: at('consumed_at'),
    ...issued(),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.id] }),
    index('id_pushed_requests_expires').on(table.expiresAt),
  ]
)

/** Assertions and DPoP proofs already seen, so each works once. */
export const replays = pgTable(
  'id_replays',
  {
    tenant: tenant(),
    /** A digest of the issuer and the `jti`: oidc-provider's own. */
    id: text('id').notNull(),
    issuer: text('issuer').notNull(),
    ...issued(),
  },
  (table) => [primaryKey({ columns: [table.tenant, table.id] }), index('id_replays_expires').on(table.expiresAt)]
)

/**
 * Sign-ins in progress. What each holds — the request, what has to be asked
 * and what was answered — is oidc-provider's, and only it reads it, so it is
 * kept as it comes; whose it is is worked out from it, to find it by.
 */
export const interactions = pgTable(
  'id_interactions',
  {
    tenant: tenant(),
    id: text('id').notNull(),
    state: jsonb('state').$type<Record<string, unknown>>().notNull(),
    /** Who was signed in when it began. */
    sessionAccountId: text('session_account_id').generatedAlwaysAs(sql`(state #>> '{session,accountId}')`),
    /** Who signed in during it. */
    loginAccountId: text('login_account_id').generatedAlwaysAs(sql`(state #>> '{result,login,accountId}')`),
    ...issued(),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.id] }),
    foreignKey({
      name: 'id_interactions_session_account_fk',
      columns: [table.tenant, table.sessionAccountId],
      foreignColumns: [accounts.tenant, accounts.id],
    }).onDelete('cascade'),
    foreignKey({
      name: 'id_interactions_login_account_fk',
      columns: [table.tenant, table.loginAccountId],
      foreignColumns: [accounts.tenant, accounts.id],
    }).onDelete('cascade'),
    index('id_interactions_session_account').on(table.tenant, table.sessionAccountId),
    index('id_interactions_login_account').on(table.tenant, table.loginAccountId),
    index('id_interactions_expires').on(table.expiresAt),
  ]
)

/** @deprecated Keys as JSON, readable by whoever reads the database. Now `sealedKeys`. */
export const oldKeys = pgTable(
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
 * What a key is for: signing tokens (`sig`), signing cookies (`cookie`), or
 * the account's own pages signing in as a service does (`client`).
 */
export const KEY_USES = ['sig', 'cookie', 'client'] as const
export type KeyUse = (typeof KEY_USES)[number]

/**
 * The keys a tenant's site signs with, when not set by environment. Each is
 * encrypted with one made from `FG_ID_SECRET`, so neither the database nor
 * the environment is enough to sign with: see `keys.ts`.
 */
export const sealedKeys = pgTable(
  'id_sealed_keys',
  {
    tenant: tenant(),
    kid: text('kid').notNull(),
    use: text('use').$type<KeyUse>().notNull(),
    /** A compact JWE: a private JWK, or a cookie secret. */
    sealed: text('sealed').notNull(),
    /** Which `FG_ID_SECRET` it is sealed with, as `secretId` names them. */
    sealedWith: text('sealed_with').notNull(),
    /** Asked to be replaced before its time: `pnpm keys rotate`. The next one is made when it is next looked at. */
    due: boolean('due').notNull().default(false),
    createdAt: createdAt(),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.kid] }),
    index('id_sealed_keys_use').on(table.tenant, table.use, table.createdAt.desc()),
    // For sealing again what a secret on its way out sealed, whichever tenant it belongs to.
    index('id_sealed_keys_sealed_with').on(table.sealedWith),
    check('id_sealed_keys_use', oneOf(table.use, KEY_USES)),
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
    url: text('url'),
    /**
     * Where it publishes the keys it signs in with. Null only for one enrolled
     * with a secret by a release before this, which cannot sign in until it
     * has some.
     */
    jwksUri: text('jwks_uri'),
    claimsEndpoint: text('claims_endpoint'),
    /** @deprecated In `clientNames`. */
    oldNames: jsonb('names').$type<Names>().notNull().default({}),
    /** @deprecated A service signs in with a key, not a secret. */
    oldSecretHashes: jsonb('secret_hashes').$type<string[]>().notNull().default([]),
    /** @deprecated In `clientUris`. */
    oldRedirectUris: jsonb('redirect_uris').$type<string[]>().notNull().default([]),
    /** @deprecated In `clientUris`. */
    oldPostLogoutRedirectUris: jsonb('post_logout_redirect_uris').$type<string[]>().notNull().default([]),
    /** @deprecated In `clientScopes` and `clientClaims`. */
    oldClaims: jsonb('claims').$type<Record<string, string[]>>().notNull().default({}),
    /** @deprecated What a client may be is the same for every one: FAPI 2.0. */
    oldMetadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: createdAt(),
    updatedAt: at('updated_at').notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.tenant, table.id] })]
)

/** Part of a client's enrolment, and gone with it. */
function ofClient(name: string, table: { tenant: AnyPgColumn; clientId: AnyPgColumn }) {
  return foreignKey({
    name: `${name}_client_fk`,
    columns: [table.tenant, table.clientId],
    foreignColumns: [clients.tenant, clients.id],
  }).onDelete('cascade')
}

/** What a service is called in other languages, where that is something else. */
export const clientNames = pgTable(
  'id_client_names',
  {
    tenant: tenant(),
    clientId: text('client_id').notNull(),
    locale: text('locale').notNull(),
    name: text('name').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.clientId, table.locale] }),
    ofClient('id_client_names', table),
  ]
)

/** Where a service may have people sent back to: signed in, or signed out. */
export const CLIENT_URI_USES = ['sign-in', 'sign-out'] as const

export const clientUris = pgTable(
  'id_client_uris',
  {
    tenant: tenant(),
    clientId: text('client_id').notNull(),
    use: text('use').$type<(typeof CLIENT_URI_USES)[number]>().notNull(),
    uri: text('uri').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.clientId, table.use, table.uri] }),
    ofClient('id_client_uris', table),
    check('id_client_uris_use', oneOf(table.use, CLIENT_URI_USES)),
  ]
)

/** The scopes a service supplies the claims of. The key says no two of a tenant's may supply one. */
export const clientScopes = pgTable(
  'id_client_scopes',
  {
    tenant: tenant(),
    scope: text('scope').notNull(),
    clientId: text('client_id').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.scope] }),
    ofClient('id_client_scopes', table),
    index('id_client_scopes_client').on(table.tenant, table.clientId),
  ]
)

/** The claims in each of those scopes. */
export const clientClaims = pgTable(
  'id_client_claims',
  {
    tenant: tenant(),
    scope: text('scope').notNull(),
    claim: text('claim').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.tenant, table.scope, table.claim] }),
    foreignKey({
      name: 'id_client_claims_scope_fk',
      columns: [table.tenant, table.scope],
      foreignColumns: [clientScopes.tenant, clientScopes.scope],
    }).onDelete('cascade'),
  ]
)

/**
 * What whoever runs this deployment had it do, each with an
 * `FG_OPERATOR_TOKEN` that works once. Of the deployment rather than a tenant.
 */
export const operations = pgTable('id_operations', {
  /** SHA-256 of the token, which is how it is known to be used up. */
  token: text('token').primaryKey(),
  /** What was done, in words. */
  operation: text('operation').notNull(),
  performedAt: at('performed_at').notNull().defaultNow(),
})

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
    decidedAt: at('decided_at').notNull(),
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

/** The policy as the organization's documents have it now, which procedure delivers: see `policy-deliveries.ts`. */
export const deliveredPolicies = deliveredPolicyTable('id_delivered_policies')
