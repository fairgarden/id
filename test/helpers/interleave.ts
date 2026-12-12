import type { Database } from '@fairgarden/id/lib/server/db'

type Kind = 'select' | 'update' | 'insert' | 'delete' | 'transaction'

/** A query being built, with something happening just before it runs. */
const delayed = <T extends object>(query: T, happen: () => Promise<unknown>): T =>
  new Proxy(query, {
    get(target, key) {
      const value = Reflect.get(target, key) as unknown
      if (typeof value !== 'function') return value
      if (key === 'then') {
        return (...handlers: [never, never]) => happen().then(() => target as unknown).then(...handlers)
      }
      return (...args: unknown[]) => {
        const next = value.apply(target, args) as unknown
        return next && typeof next === 'object' ? delayed(next, happen) : next
      }
    },
  })

/**
 * The database, with something else getting in just before its next query of
 * one kind: another request, as far as the code under test can tell. The one
 * connection these tests have cannot run two at once, so a race is played out
 * in order instead, at the worst moment for it.
 */
export const interleave = <D extends object>(
  database: D,
  kind: Kind,
  happen: () => Promise<unknown>
): D => {
  let done = false
  return new Proxy(database, {
    get(target, key) {
      const value = Reflect.get(target, key) as unknown
      if (typeof value !== 'function') return value
      return (...args: unknown[]) => {
        if (key !== kind || done) return value.apply(target, args) as unknown
        done = true
        // A transaction starts as it is called; any other query as it is awaited.
        if (kind === 'transaction') return happen().then(() => value.apply(target, args) as unknown)
        return delayed(value.apply(target, args) as object, happen)
      }
    },
  })
}

/** The same, inside the next transaction, with that transaction to do it in. */
export const interleaveTransaction = (
  database: Database,
  kind: Kind,
  happen: (tx: Database) => Promise<unknown>
): Database => {
  let done = false
  return new Proxy(database, {
    get(target, key) {
      const value = Reflect.get(target, key) as unknown
      if (typeof value !== 'function') return value
      if (key !== 'transaction' || done) return value.bind(target)
      done = true
      return (act: (tx: Database) => Promise<unknown>) =>
        target.transaction((tx) => act(interleave(tx as unknown as Database, kind, () => happen(tx as unknown as Database))))
    },
  })
}
