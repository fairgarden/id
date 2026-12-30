import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { ROOT } from './helpers/database'

/**
 * A service is told when what it knows of somebody is something else, when it
 * may not know it any more, and when a sign-in there is over: see
 * lib/server/signals.ts. So whatever changes a table that any of these comes
 * from has that written down, in the same transaction. This finds what does
 * not, by its source.
 */
const FROM = new Set(['accounts', 'addresses', 'verifications', 'usernames', 'grants', 'grantScopes', 'sessions', 'sessionClients', 'positionsHeld', 'positionHolders'])
const TELL = ['tell', 'withItsUsername', 'takenBack', 'sessionsEnded', 'signInsEnded', 'leave', 'endGrants', 'telling', 'positionsChanged']

/** What changes one of them, and has nothing to say: why. */
const NEED_NOT: Record<string, string> = {
  'accounts.ts changeUnverifiedEmail': 'changes an address that nobody has proven, which no service is told',
  'accounts.ts changedNow': 'says when, for what tells the rest',
  'accounts.ts createAccount': 'makes one that no service knows yet',
  'accounts.ts deleteUnused': 'deletes one that no service ever knew',
  'accounts.ts saveAddress': 'is part of `write`, which tells',
  'accounts.ts settle': 'leaves it to `verifyEmail`, and gives it the account as it was',
  'adapter.ts Store.destroy': 'is for what no service is told of: a session and a grant have their own',
  'adapter.ts UnderGrant.revokeByGrantId': 'deletes what is under a grant, which stays',
  'adapter.ts signedInTo': 'begins a sign-in at a service, whose ID token tells it',
  'clients.ts saveClient': 'is about a service, and nobody who uses it',
  'policy.ts sweep': 'has grants end sooner, which `sweepExpired` tells of once they have',
  'positions.ts add': 'is part of what `telling` tells of, whoever is given one',
  'positions.ts keepWhat': 'keeps what somebody was seen to be let do by it, and nobody holds anything else for that',
  'positions.ts leave': 'is part of what `telling` tells of, by `end` and `handOver`',
  'positions.ts markToTell': 'says when, for `tellOfToday`',
  'positions.ts settlePosition': 'is part of `tellResult`, which tells',
  'usernames.ts countTry': 'counts what was tried',
  'usernames.ts giveUsername': 'is part of `giveUsernameTo`, which tells',
  'usernames.ts keep': 'is part of `settleUsername`, which `withItsUsername` tells of, and of `giveUsername`',
  'usernames.ts passUsernameOn': 'is part of `settle`, which `verifyEmail` tells of',
  'usernames.ts take': 'is part of `settleUsername`, which `withItsUsername` tells of, and of `giveUsername`',
  'verifications.ts resealVerifications': 'seals what is there again',
}

/** Every function of a file that changes one of these, and whether it has it told. */
const changersOf = (file: string, text: string): { name: string; tells: boolean }[] => {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true)
  /** What this file calls a table, by any name it gave it. */
  const names = new Map<string, string>()
  const found = new Map<string, boolean>()
  /** One that is not schema.ts's own name for a table could be any of them. */
  const counts = (table: ts.Expression | undefined): boolean => table !== undefined && (!ts.isIdentifier(table) || !names.has(table.text) || FROM.has(names.get(table.text)!))
  /** `tx.update(…).set(…)`, and not that of a hash. */
  const next: Record<string, string> = { insert: 'values', update: 'set', delete: 'where' }
  const changes = (node: ts.CallExpression): boolean =>
    ts.isPropertyAccessExpression(node.expression) &&
    ts.isPropertyAccessExpression(node.parent) &&
    next[node.expression.name.text] === node.parent.name.text &&
    counts(node.arguments[0])
  const tells = (node: ts.Node): boolean =>
    (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && TELL.includes(node.expression.text)) || (ts.forEachChild(node, (child) => tells(child) || undefined) ?? false)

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
    if (ts.isCallExpression(node) && changes(node)) found.set(inside?.name ?? 'as it loads', inside !== undefined && tells(inside.node))
    ts.forEachChild(node, (child) => visit(child, inside))
  }
  visit(source, undefined)
  return [...found].map(([name, does]) => ({ name: `${path.basename(file)} ${name}`, tells: does }))
}

const changers = fs
  .readdirSync(path.join(ROOT, 'lib/server'), { recursive: true, encoding: 'utf8' })
  .map((file) => path.join(ROOT, 'lib/server', file))
  .filter((file) => /(?<!\.d)\.ts$/.test(file))
  .flatMap((file) => changersOf(file, fs.readFileSync(file, 'utf8')))

describe('whatever changes what a service was told, or may be', () => {
  it('has it told, or is listed here with why it need not', () => {
    expect(changers.filter(({ name, tells }) => !tells && !(name in NEED_NOT)).map(({ name }) => name)).toEqual([])
  })

  it('is listed only while it is there, and does not', () => {
    const silent = new Set(changers.filter(({ tells }) => !tells).map(({ name }) => name))
    expect(Object.keys(NEED_NOT).filter((name) => !silent.has(name))).toEqual([])
  })

  it('is found: by any name a file has for a table, and in a method', () => {
    const text = `
      import { accounts, grants as given, tenants } from './schema.ts'
      export const plain = (tx) => tx.update(accounts).set(x)
      export const renamed = async (tx) => { await tx.delete(given).where(x) }
      class Kept { async save() { await tx.insert(given).values(x); await takenBack(tx, x, y) } async load() { return tx.select().from(given) } }
      const unknown = (tx, table) => tx.delete(table).where(x)
      const other = (tx) => { hash.update(accounts).digest(); return tx.insert(tenants).values(x) }`
    expect(changersOf('made-up.ts', text)).toEqual([
      { name: 'made-up.ts plain', tells: false },
      { name: 'made-up.ts renamed', tells: false },
      { name: 'made-up.ts Kept.save', tells: true },
      { name: 'made-up.ts unknown', tells: false },
    ])
  })
})
