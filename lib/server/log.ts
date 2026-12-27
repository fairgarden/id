/**
 * Errors as a log may have them: what failed and where, and nothing anybody
 * told this service. What the database refuses comes with everything the query
 * was given, and an address a mail server refuses comes with the address; a
 * log is read by more people than an account is, and kept for longer.
 *
 * Loaded natively by the CLI as well, so it keeps to syntax Node can strip.
 */

interface Failure extends Error {
  code?: unknown
  /** Drizzle's: the query as it was sent, with `$1` where a value goes. */
  query?: unknown
  /** Postgres's: whose rule it was, and never `detail`, which quotes the row. */
  table?: unknown
  column?: unknown
  constraint?: unknown
  errors?: unknown
}

const NO_FRAMES = /^\s+at /

/** What is wrong, with whatever it quotes of somebody left out. */
const said = (error: Failure): string => {
  if (typeof error.query === 'string') return `Failed query: ${error.query}`
  // Quoted from what was read: a parser's words, and Postgres's of a value it cannot take.
  if (error instanceof SyntaxError || (typeof error.code === 'string' && /^22[0-9A-Z]{3}$/.test(error.code))) return 'What it was given could not be read'
  return error.message.replace(/[^\s<>()[\]"',;:=]+@[^\s<>()[\]"',;]+/g, '(an address)')
}

/** The same error, and what caused it, a few deep, fit to log or to be thrown to whoever logs it. */
export const withoutValues = (error: unknown, deep = 5): Error => {
  if (!(error instanceof Error)) return new Error(`Something that is not an error was thrown: ${typeof error}`)
  const failure = error as Failure
  const { cause, errors } = failure
  const rule = (['code', 'table', 'column', 'constraint'] as const).flatMap((key) => (typeof failure[key] === 'string' ? [`${key} ${failure[key]}`] : []))
  const message = [said(failure), ...(rule.length > 0 ? [`(${rule.join(', ')})`] : [])].join(' ')
  const plain = new Error(message, cause === undefined || deep === 0 ? undefined : { cause: withoutValues(cause, deep - 1) })
  plain.name = failure.name
  // The message is in the stack too, so only the frames are kept.
  const frames = (failure.stack ?? '').split('\n').filter((line) => NO_FRAMES.test(line))
  plain.stack = [`${plain.name}: ${message}`, ...frames].join('\n')
  return Array.isArray(errors) && deep > 0 ? Object.assign(plain, { errors: errors.map((one) => withoutValues(one, deep - 1)) }) : plain
}

/** Say that something failed. Every error this service logs goes through here. */
export const logError = (what: string, error: unknown): void => console.error(what, withoutValues(error))

/** A function handed to a package that logs what it throws. */
export const withoutValuesFrom = <Args extends unknown[], Result, Extra>(run: ((...args: Args) => Result | Promise<Result>) & Extra) =>
  Object.assign(async (...args: Args): Promise<Result> => {
    try {
      return await run(...args)
    } catch (error) {
      throw withoutValues(error)
    }
  }, run)

/** The same of every function in an object. */
export const withoutValuesFromEach = <Store extends object>(store: Store): Store =>
  Object.fromEntries(Object.entries(store).map(([name, value]) => [name, typeof value === 'function' ? withoutValuesFrom(value) : value])) as Store
