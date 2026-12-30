import fs from 'node:fs'
import path from 'node:path'
import { is } from 'drizzle-orm'
import { getTableConfig, PgTable } from 'drizzle-orm/pg-core'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import * as schema from '@fairgarden/id/lib/server/schema'
import { ROOT } from './helpers/database'

/**
 * An account passes to whoever proves its address, and a request that read
 * whose something was just before must not go by that just after. So whatever
 * reads something that leads to an account remembers whose the account was
 * (lib/server/passing.ts). This finds what does not, by its source.
 */
const REMEMBER = ['sameHolder', 'passedOnHere', 'stillHeld', 'isStillTheirs', 'stands', 'stillTheirs', 'withAddresses', 'findAccount', 'readPasskeys', 'readGrants']

/** What reads such a thing, and need not remember: why. */
const NEED_NOT: Record<string, string> = {
  'accounts.ts addPasskey': 'returns the passkey it was given, for an account `standing` holds',
  'accounts.ts deletePasskey': 'only holds the account it was given, to remove a passkey of that one',
  'accounts.ts deleteUnused': 'asks whether anybody uses the account it was given, which `standing` holds, and not who',
  'accounts.ts renamePasskey': 'returns a passkey of the account it was given',
  'adapter.ts endGrants': 'is of whoever each grant it was given says',
  'adapter.ts endSession': 'ends the session it was given, whoever it is of',
  'adapter.ts leave': 'is of whoever the session it was given is of',
  'adapter.ts passOn': 'is what passes an account on',
  'adapter.ts holdGrants': 'only holds what is of the account it was given, to end it',
  'adapter.ts revokeGrant': 'takes away the grant it was given, whoever it is of, and their others while that is there',
  'adapter.ts signOutEverywhere': 'only holds what is of the account it was given, which `standing` holds, to end it',
  'adapter.ts UnderGrant.revokeByGrantId': 'holds a grant, to delete what is under it',
  'adapter.ts sweepExpired': 'deletes what it reads',
  'checks.ts decisionOf': 'is of a request `findReview` found the account of, with who decided it by `displayNamesOf`',
  'checks.ts isSame': 'only compares, for an account `standing` holds',
  'checks.ts lockedAmong': 'says which details, and not whose',
  'checks.ts lockedOf': 'says whose by `displayNamesOf`',
  'checks.ts recorded': 'is only of the account it was given, by `findAccountByEmail` or as `standing` holds it',
  'checks.ts timeOf': 'is when a request was decided, for a comparison in the database',
  'checks.ts waitingFor': 'says whose by `displayNamesOf`',
  "cli.ts 'policy log'": 'is for whoever runs the deployment, who is no account',
  'contacts.ts contactUsesOf': 'is only of the account it was given, by `withAddresses`',
  'details.ts locksOf': 'is only of the account it was given, by `withAddresses`',
  'name-tags.ts batchesIn': 'says who made them by `displayNamesOf`, and whose they are by `tagsIn`',
  'organization.ts isOpenedUnproven': 'says whether an address was proven, and not whose',
  'organization.ts openerOf': 'says who opened the site, which is only compared with whoever asks, as `organizerClaim` does',
  'organization.ts standingOf': 'says whether there is any account; who opened the site is only compared',
  'passkeys.ts anyPasskeyHere': 'says whether there is any passkey',
  'passkeys.ts passkeyStands': 'says whether a passkey is still there',
  'policy.ts hasDecidedBy': 'says whether some rules decided anything here, and not of whom',
  'position-keeping.ts findMembers': 'is only of accounts whose address is proven, which pass to nobody any more',
  'positions.ts hold': 'only holds the accounts it was given, and says which there are',
  'positions.ts holdsNow': 'holds the account it was given, and leaves what it has to `holdersNow`',
  'positions.ts leave': 'ends what it was given, which `openBy` read with whose it is',
  'positions.ts passPositionsOn': 'is part of what passes an account on',
  'positions.ts passedSince': 'says which have passed on since a meeting decided something, so that they have nothing by it',
  'positions.ts settlePosition': 'only compares who left with who holds, and leaves out what is nobody’s any more',
  'positions.ts takeFounding': 'is of whoever has the account that the service that keeps the membership names, as that has them be already, or who has proven the address',
  'positions.ts tellOfToday': 'has services told that whoever holds something does, and gives nobody anything',
  'positions.ts tellResult': 'leaves out who has an account from somebody else since, by `passedSince`',
  'sign-in.ts finishEmailVerification': 'compares the account with the one it was given, and changes it by `verifyEmail`',
  'sign-in.ts verificationSent': 'counts, for the account it was given',
  'signals-sending.ts giveUp': 'counts, for each service',
  'signals-sending.ts inItsTurn': 'says only that something is there',
  'signals-sending.ts secondsUntilNext': 'says only when',
  'signals-sending.ts waitingFor': 'says only for which services',
  'signals-sending.ts take': 'is for whoever has the account as it is sent, which `readNow` asks for, once the sessions of whoever had it before are over',
  'signals.ts allowedTo': 'is only of the account it was given, as it is held or by `findAccount`',
  'username-digests.ts keyOf': 'is for a digest of each username, and not whose they are',
  'usernames.ts usernamesIn': 'is for `everybodyNamed`, which goes by the accounts it read',
  'usernames.ts usernamesOf': 'is only of the account it was given, by `withAddresses` or as it is held',
  'verifications.ts resealVerifications': 'seals what it reads again, and tells nobody',
  'verifications.ts verifiedOf': 'is only of the account it was given, by `withAddresses`',
}

const tables = Object.entries(schema).flatMap(([name, value]): [string, PgTable][] => (is(value, PgTable) ? [[name, value]] : []))
/** What has an account's ID and no foreign key to say so, which nothing here could find by itself. */
const BY_HAND = ['nameTagBatches', 'oldOidc', 'organizations', 'policyDecisions', 'signals']
/** By the names they have in schema.ts: the accounts, what refers to them, and what refers to that. */
const leading = new Set(['accounts', ...BY_HAND])
for (let before = 0; before < leading.size; ) {
  before = leading.size
  for (const [name, table] of tables) {
    const to = getTableConfig(table).foreignKeys.map((key) => tables.find(([, other]) => other === key.reference().foreignTable)?.[0])
    if (to.some((other) => other && leading.has(other))) leading.add(name)
  }
}

const READS = new Set(['from', 'leftJoin', 'innerJoin', 'rightJoin', 'fullJoin'])
const CHANGES = new Set(['insert', 'update', 'delete'])

/** Every function of a file that reads something leading to an account, and whether it remembers. */
const readersOf = (file: string, text: string): { name: string; remembers: boolean }[] => {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true)
  /** What this file calls a table, by any name it gave it. */
  const names = new Map<string, string>()
  const found = new Map<string, boolean>()
  const called = (node: ts.CallExpression) => (ts.isPropertyAccessExpression(node.expression) ? node.expression.name.text : undefined)
  /** One that is not schema.ts's own name for a table could be any of them. */
  const leads = (argument: ts.Expression | undefined): boolean =>
    argument !== undefined && (!ts.isIdentifier(argument) || !names.has(argument.text) || leading.has(names.get(argument.text)!))
  /** `database.select().from(…)`, and not `Array.from(…)`. */
  const reads = (node: ts.CallExpression): boolean =>
    READS.has(called(node) ?? '') && ts.isPropertyAccessExpression(node.expression) && ts.isCallExpression(node.expression.expression)
  /** The table a chain ending in `returning` changes. */
  const changed = (node: ts.Expression): boolean => {
    for (let at: ts.Node = node; ; ) {
      if (ts.isCallExpression(at)) {
        if (CHANGES.has(called(at) ?? '')) return leads(at.arguments[0])
        at = at.expression
      } else if (ts.isPropertyAccessExpression(at)) at = at.expression
      else return false
    }
  }
  const remembers = (node: ts.Node): boolean =>
    (ts.isCallExpression(node) && REMEMBER.includes(ts.isIdentifier(node.expression) ? node.expression.text : (called(node) ?? ''))) ||
    (ts.forEachChild(node, (child) => remembers(child) || undefined) ?? false)

  const visit = (node: ts.Node, unit: { name: string; node: ts.Node } | undefined): void => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier) && /\/schema(\.ts)?$/.test(node.moduleSpecifier.text)) {
      const bindings = node.importClause?.namedBindings
      if (bindings && ts.isNamedImports(bindings)) for (const one of bindings.elements) names.set(one.name.text, (one.propertyName ?? one.name).text)
    }
    const inside =
      unit && !ts.isClassDeclaration(unit.node)
        ? unit
        : ts.isMethodDeclaration(node) || ((ts.isVariableDeclaration(node) || ts.isFunctionDeclaration(node) || ts.isClassDeclaration(node)) && !unit)
          ? { name: [unit?.name, node.name?.getText(source)].filter(Boolean).join('.'), node }
          : unit
    if (ts.isCallExpression(node)) {
      const all = called(node) === 'returning' && (node.arguments.length === 0 || /accountId/i.test(node.arguments[0].getText(source)))
      if ((reads(node) && leads(node.arguments[0])) || (all && changed(node.expression))) {
        found.set(inside?.name ?? 'as it loads', inside !== undefined && remembers(inside.node))
      }
    }
    ts.forEachChild(node, (child) => visit(child, inside))
  }
  visit(source, undefined)
  return [...found].map(([name, does]) => ({ name: `${path.basename(file)} ${name}`, remembers: does }))
}

const sources = (['lib', 'app'] as const)
  .flatMap((folder) => fs.readdirSync(path.join(ROOT, folder), { recursive: true, encoding: 'utf8' }).map((file) => path.join(ROOT, folder, file)))
  .filter((file) => /(?<!\.d)\.tsx?$/.test(file) && !file.endsWith('/passing.ts'))
const readers = sources.flatMap((file) => readersOf(file, fs.readFileSync(file, 'utf8')))

describe('whatever reads something that leads to an account', () => {
  it('remembers whose the account was, or is listed here with why it need not', () => {
    expect(readers.filter(({ name, remembers }) => !remembers && !(name in NEED_NOT)).map(({ name }) => name)).toEqual([])
  })

  it('is listed only while it is there, and does not', () => {
    const forgets = new Set(readers.filter(({ remembers }) => !remembers).map(({ name }) => name))
    expect(Object.keys(NEED_NOT).filter((name) => !forgets.has(name))).toEqual([])
  })

  it('is found: by any name a file has for a table, joined, changed, or in a method', () => {
    expect([...leading].sort()).toEqual([
      'accessTokens', 'accounts', 'addresses', 'authorizationCodes', 'contactUses', 'detailEvents', 'detailLocks', 'detailRequests', 'electionLeavers', 'emailVerifications', 'grantScopes', 'grants',
      'interactions', 'nameTagBatches', 'nameTags', 'oldOidc', 'organizations', 'passkeys', 'policyDecisions', 'positionHolders', 'refreshTokens', 'sessionClients', 'sessions', 'signals', 'usernames', 'verifications',
    ])
    const text = `
      import { accounts, passkeys as keys, tenants } from './schema.ts'
      export const plain = async (database) => database.select().from(keys).where(x)
      export const joined = async (database) => database.select().from(tenants).leftJoin(accounts, x)
      const changing = async (database) => { const [row] = await database.update(keys).set(x).where(y).returning(); return row }
      const naming = (database) => database.delete(keys).returning({ whose: keys.accountId })
      class Kept { async load() { return db().select().from(accounts) } async save() { await stillHeld(tx); return tx.select().from(accounts) } }
      const unknown = (database, table) => database.select().from(table)
      const other = (database) => Array.from(database.select().from(tenants))
      const onlyId = (database) => database.delete(keys).returning({ id: keys.id })`
    expect(readersOf('made-up.ts', text)).toEqual([
      { name: 'made-up.ts plain', remembers: false },
      { name: 'made-up.ts joined', remembers: false },
      { name: 'made-up.ts changing', remembers: false },
      { name: 'made-up.ts naming', remembers: false },
      { name: 'made-up.ts Kept.load', remembers: false },
      { name: 'made-up.ts Kept.save', remembers: true },
      { name: 'made-up.ts unknown', remembers: false },
    ])
  })
})
