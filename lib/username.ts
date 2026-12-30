// Relative, as Node resolves no alias.
import { LANGUAGE_TAGS } from './languages.ts'

/**
 * Usernames: what the address of somebody's page has for them, as in
 * `members.example.org/maya-o`. It is on a name tag, read out loud and typed
 * by hand, so it is made of the name they go by and nobody types their own:
 * `usernameFrom` makes one, and `usernameIn` reads one that somebody typed.
 * Who has which is in lib/server/usernames.ts.
 *
 * Lower case, words joined by hyphens, with no digits, dots or apostrophes.
 * Latin letters have no marks, as few keyboards have them all; other scripts
 * are as they are written. One script to a username, so that it can be typed
 * without changing keyboards, and none is made to look like another.
 *
 * Loaded natively by the CLI as well, so it keeps to syntax Node can strip.
 */

/** How long one may be, which is how long a name may be. */
const LONGEST = 200

/** What is there and is not seen: joiners, and the marks for another form of a letter. An address has none that anybody could type. */
const UNSEEN = /\p{Default_Ignorable_Code_Point}/gu
/** Dots, and what is typed or written for an apostrophe: Hawaiian, Uzbek, Hebrew and what is spelled out from Arabic each have their own. */
const DROPPED = /[.'’‘‛＇`´ʹʺʻʼʽʾʿˈˊˋ′Ꞌꞌ՚׳״]/gu
/** The dot in “Gal·la”. Between other letters it divides words: “阿里·汗”. */
const INNER_DOT = /(?<=\p{Script=Latin}\p{M}*)·(?=\p{Script=Latin})/gu
/** What only makes an Arabic word longer. */
const STRETCHED = /\u0640/gu
/** Two vowels, of Thai and of Lao, that are one letter: taken apart, they are not what a keyboard types. */
const WHOLE = /[^\u0e33\u0eb3]+/gu

/** Latin letters that are no other letter with a mark: as they are written where there are none of them. */
const WRITTEN: Record<string, string> = {
  ß: 'ss', æ: 'ae', œ: 'oe', ø: 'o', đ: 'd', ð: 'd', þ: 'th', ł: 'l', ı: 'i', ȷ: 'j', ħ: 'h', ŧ: 't', ŋ: 'n', ĸ: 'k', ƶ: 'z', ƀ: 'b', ǥ: 'g',
  // Azerbaijani, and what languages of West Africa are written with.
  ə: 'a', ǝ: 'e', ɛ: 'e', ɔ: 'o', ɓ: 'b', ɖ: 'd', ɗ: 'd', ƒ: 'f', ɣ: 'g', ɡ: 'g', ƙ: 'k', ɲ: 'n', ɩ: 'i', ɨ: 'i', ʊ: 'u', ʉ: 'u', ʋ: 'v', ƴ: 'y', ɑ: 'a',
}

/** Scripts whose letters are whole without marks: one that stands on a letter by itself says how to read it, and few type it. */
const LETTERS = ['Latin', 'Cyrillic', 'Greek', 'Arabic', 'Hebrew', 'Armenian', 'Georgian', 'Hangul', 'Ethiopic', 'Syriac', 'Tifinagh', 'Cherokee', 'Adlam']
/** Scripts in which marks are vowels, and part of how a name is written. */
const WITH_MARKS = [
  ...['Bengali', 'Devanagari', 'Gujarati', 'Gurmukhi', 'Kannada', 'Khmer', 'Lao', 'Malayalam', 'Mongolian', 'Myanmar', 'Nko', 'Oriya'],
  ...['Sinhala', 'Tamil', 'Telugu', 'Thaana', 'Thai', 'Tibetan'],
]
const only = (...scripts: string[]) => new RegExp(`^(?:${scripts.map((script) => `\\p{Script_Extensions=${script}}`).join('|')})+$`, 'u')
/** Each script, by what a word in it is. A Japanese name can have all three of its own. */
const SCRIPTS = [
  ...LETTERS.map((script) => ({ script, letters: only(script), marks: false })),
  { script: 'Han', letters: only('Han', 'Hiragana', 'Katakana'), marks: false },
  ...WITH_MARKS.map((script) => ({ script, letters: only(script), marks: true })),
]
const scriptOf = (word: string) => {
  const letters = word.replace(/[^\p{L}]/gu, '')
  return SCRIPTS.find((one) => one.letters.test(letters))
}

/** A letter under more marks than any is written with, or twice under the same. */
const PILED = /\p{M}{6}|(\p{M})\1/u
/** The parts of a Korean syllable, which are no letters by themselves. */
const PARTS = /[\u1100-\u11ff\ua960-\ua97f\ud7b0-\ud7ff]/u

/** One word of a username, by the script it is in; undefined for a word that is no part of one. */
const wordIn = (word: string, { script, marks }: (typeof SCRIPTS)[number]): string | undefined => {
  if (script === 'Latin') {
    const plain = word.normalize('NFD').replace(/\p{M}+/gu, '').replace(/[^a-z]/gu, (letter) => WRITTEN[letter] ?? letter)
    return /^[a-z]+$/.test(plain) ? plain : undefined
  }
  if (!marks) return PARTS.test(word) ? undefined : word.replace(/\p{M}+/gu, '')
  return PILED.test(word) ? undefined : word
}

/** The words of a text as a username would have them: each with its digits still in it. */
const wordsOf = (text: string): string[] =>
  text
    .replace(UNSEEN, '')
    .replace(DROPPED, '')
    .replace(WHOLE, (part) => part.normalize('NFKC'))
    // Again, for what that has made of one sign: “…”.
    .replace(DROPPED, '')
    .replace(INNER_DOT, '')
    .replace(STRETCHED, '')
    .toLowerCase()
    .normalize('NFC')
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    // A mark on nothing.
    .map((word) => word.replace(/^\p{M}+/u, ''))
    .filter(Boolean)

const joined = (words: (string | undefined)[]): string | undefined => {
  const username = words.join('-')
  return words.length > 0 && !words.includes(undefined) && username.length <= LONGEST ? username : undefined
}

/**
 * The username a name makes, or undefined where it makes none: nothing in it
 * is a letter, say, or one word is in two scripts.
 *
 * There is never a number in one. A word that begins with one is left out
 * (“3rd”), and in another it is what goes. Where a name is written twice, each
 * in a script of its own (“David Li 李大伟”), it is made of the first.
 */
export const usernameFrom = (name: string): string | undefined => {
  const words = wordsOf(name)
    .filter((word) => !/^\p{N}/u.test(word))
    .map((word) => word.replace(/\p{N}\p{M}*/gu, ''))
  const scripts = words.map(scriptOf)
  const [first] = scripts
  if (!first || scripts.includes(undefined)) return undefined
  return joined(words.filter((_, at) => scripts[at] === first).map((word) => wordIn(word, first)))
}

const decoded = (typed: string): string | undefined => {
  try {
    return decodeURIComponent(typed)
  } catch {
    return undefined
  }
}

/**
 * The username that somebody typed, however they did: with capitals or marks,
 * with spaces, or as a browser has it in an address. Undefined for what is
 * none, with a digit in it, say. That is not left out here as it is in a name:
 * `maya-o2` is nobody, and not Maya O.
 */
export const usernameIn = (typed: string): string | undefined => {
  if (typed.length > LONGEST * 12) return undefined
  const words = wordsOf(decoded(typed) ?? '')
  const scripts = words.map(scriptOf)
  const [first] = scripts
  if (!first || scripts.some((script) => script !== first) || words.some((word) => /\p{N}/u.test(word))) return undefined
  return joined(words.map((word) => wordIn(word, first)))
}

/** Letters of other scripts that are drawn as a Latin one is. Never another, nor one less: see `looksOf`. */
const AS_LATIN: Record<string, string> = {
  а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', у: 'y', х: 'x', к: 'k', м: 'm', т: 't', г: 'r', і: 'i', ј: 'j', ѕ: 's', һ: 'h', ԁ: 'd', ԛ: 'q', ԝ: 'w', ӏ: 'l', ѵ: 'v',
  α: 'a', ε: 'e', ο: 'o', ν: 'v', ι: 'i', ρ: 'p', υ: 'u', κ: 'k', χ: 'x', γ: 'y', τ: 't', η: 'n', ω: 'w', ϳ: 'j',
}
/** And letters that are drawn as another of their own script is, or that a keyboard has two of. Never another, nor one less, either. */
const AS_ANOTHER: Record<string, string> = {
  ς: 'σ',
  أ: 'ا', إ: 'ا', آ: 'ا', ٱ: 'ا', ي: 'ی', ى: 'ی', ئ: 'ی', ې: 'ی', ك: 'ک', ه: 'ہ', ھ: 'ہ', ە: 'ہ', ۀ: 'ہ', ۂ: 'ہ', ة: 'ہ', ۃ: 'ہ', ؤ: 'و', ۓ: 'ے',
  ー: '一', ニ: '二', ロ: '口', カ: '力', エ: '工', ト: '卜', タ: '夕', ハ: '八', ヌ: '又', へ: 'ヘ', べ: 'ベ', ぺ: 'ペ', り: 'リ',
}

/**
 * What a username looks like: the same for two that somebody would take for
 * one another, by a letter from another script or a mark. Nobody is given one
 * that looks like somebody else's, so this is what they are compared by; and
 * what somebody typed is looked up by, as many keyboards have one letter for
 * two: `федор-с` leads to `фёдор-с`.
 *
 * What it answers can never change, for any username, once anybody has one.
 * Which were somebody's is kept only as digests of it (username-digests.ts),
 * and can't be worked out anew: answered another way, one that was somebody's
 * would be free, and given to the next person of that name. A list in
 * test/username.test.ts holds the two tables to what they were.
 */
export const looksOf = (username: string): string => {
  const plain = username.normalize('NFD').replace(/(?<=[\p{Script=Cyrillic}\p{Script=Greek}])\p{M}+/gu, '').normalize('NFC')
  const latin = [...plain].map((letter) => AS_LATIN[letter] ?? letter).join('')
  return /^[a-z-]+$/.test(latin) ? latin : [...plain].map((letter) => AS_ANOTHER[letter] ?? letter).join('')
}

/**
 * What nobody goes by: an address on any of a site's services that is one of
 * its own pages, now or by and by, or that would have somebody taken for the
 * organization or whoever runs it. Wide, as one that somebody has can't be a
 * page any more. No names people have, but for the languages: those are the
 * first part of an address.
 */
const RESERVED: readonly string[] = [
  // Under every service, and what browsers and programs ask a site for.
  ...['_next', 'api', 'auth', 'brand', 'health', 'healthz', 'oauth', 'oidc', 'openapi', 'openid', 'static', 'assets', 'files', 'images', 'public', 'well-known', 'favicon', 'robots', 'sitemap', 'manifest'],
  ...['callback', 'webhook', 'webhooks', 'graphql', 'index', 'home', 'new', 'edit', 'delete', 'remove', 'create', 'add', 'null', 'undefined', 'true', 'false', 'none', 'error', 'errors', 'not-found', 'test', 'demo', 'example', 'www', 'mail', 'email', 'ftp'],
  // The account's.
  ...['account', 'accounts', 'access', 'checks', 'consent', 'details', 'emails', 'interaction', 'language', 'login', 'logout', 'sign-in', 'sign-out', 'sign-up', 'signin', 'signout', 'signup', 'signed-out', 'sign-in-ended', 'register', 'passkey', 'passkeys', 'password', 'passwords', 'privacy', 'security', 'session', 'sessions', 'settings', 'preferences', 'setup', 'verify', 'welcome', 'username', 'usernames', 'services', 'service', 'shared', 'id', 'me', 'my', 'you'],
  // The membership's.
  ...['advisor', 'advisors', 'applicant', 'applicants', 'application', 'applications', 'application-form', 'apply', 'directory', 'dues', 'friend', 'friends', 'guest', 'guests', 'hours', 'invitation', 'invitations', 'invite', 'invites', 'join', 'list', 'member', 'members', 'membership', 'people', 'person', 'profile', 'profiles', 'referral', 'referrals', 'reminder', 'reminders', 'roll', 'search', 'status', 'tag', 'tags', 'user', 'users', 'volunteer', 'volunteers', 'waitlist'],
  // What an organization does, and what it has to say for itself.
  ...['about', 'agenda', 'agendas', 'agreement', 'agreements', 'announcements', 'archive', 'archives', 'availability', 'ballot', 'ballots', 'blog', 'board', 'budget', 'budgets', 'bylaws', 'calendar', 'chat', 'committee', 'committees', 'contact', 'contribute', 'directors', 'docs', 'document', 'documents', 'donate', 'donation', 'donations', 'download', 'downloads', 'election', 'elections', 'event', 'events', 'expenses', 'faq', 'feedback', 'finance', 'finances', 'form', 'forms', 'gather', 'groups', 'group', 'guidelines', 'handbook', 'help', 'incident', 'incidents', 'inventory', 'invoice', 'invoices', 'jobs', 'legal', 'license', 'licenses', 'map', 'maps', 'meeting', 'meetings', 'message', 'messages', 'minutes', 'motion', 'motions', 'news', 'newsletter', 'notifications', 'officers', 'orders', 'organization', 'payment', 'payments', 'photos', 'plots', 'policies', 'policy', 'positions', 'procedure', 'procedures', 'program', 'programs', 'projects', 'project', 'purchases', 'receipts', 'records', 'report', 'reports', 'requests', 'resources', 'roles', 'rules', 'schedule', 'shop', 'store', 'sign', 'signatures', 'stats', 'statistics', 'subscribe', 'tasks', 'team', 'teams', 'terms', 'tickets', 'tools', 'treasury', 'unsubscribe', 'updates', 'vote', 'votes', 'voting', 'wiki', 'work'],
  // Whom somebody would be taken for.
  ...['admin', 'admins', 'administrator', 'administrators', 'anonymous', 'everybody', 'everyone', 'fairgarden', 'fair-garden', 'garden', 'gardens', 'info', 'moderator', 'moderators', 'nobody', 'no-reply', 'noreply', 'office', 'official', 'operator', 'owner', 'postmaster', 'president', 'root', 'secretary', 'somebody', 'staff', 'steward', 'support', 'system', 'treasurer', 'unknown', 'webmaster'],
  ...LANGUAGE_TAGS.map((tag) => tag.toLowerCase()),
]
const RESERVED_LOOKS: ReadonlySet<string> = new Set(RESERVED.map(looksOf))

/** Whether a username is one that nobody goes by. */
export const isReserved = (username: string): boolean => RESERVED_LOOKS.has(looksOf(username))

/** The words of a username, or of a name as one has them. */
const partsOf = (username: string): string[] => username.split('-')

/** Han, kana and Hangul: one character is much of a name, and there are no initials. */
const DENSE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u

/**
 * Whether all of somebody's legal name is in a username: each of its words, in
 * any order, or run together; whatever else there is with them.
 */
export const tellsLegalName = (username: string, legalName: string): boolean => {
  const legal = usernameFrom(legalName)
  if (!legal) return false
  const [mine, theirs] = [partsOf(username), partsOf(legal)]
  const left = [...mine]
  const each = theirs.every((word) => {
    const at = left.indexOf(word)
    if (at >= 0) left.splice(at, 1)
    return at >= 0
  })
  const together = theirs.join('')
  // Some of its words after each other, as they are divided here.
  const inRow = mine.some((_, from) => mine.slice(from).some((_word, more) => mine.slice(from, from + more + 1).join('') === together))
  return each || inRow || (DENSE.test(together) && mine.join('').includes(together))
}

/**
 * Whether a username says more of somebody's legal name than what they go by
 * does: a word of it, or more of its first letters. One letter is an initial,
 * and says nothing.
 */
export const tellsMoreThan = (username: string, legalName: string, goesBy: string | null): boolean => {
  const legal = usernameFrom(legalName)
  if (!legal) return false
  /** How much of a word is in a username: as many of its first letters as one of the words there begins with, or as are inside it. */
  const told = (word: string, inside: string): number => {
    const all = [...word]
    for (let count = all.length; count > 0; count -= 1) {
      const start = all.slice(0, count).join('')
      const least = DENSE.test(start) ? 1 : 2
      if (count >= least && partsOf(inside).some((part) => part.startsWith(start) || (count > least && part.includes(start)))) return count
      if (count >= least && DENSE.test(start) && inside.includes(start)) return count
    }
    return 0
  }
  return partsOf(legal).some((word) => {
    // A Chinese or a Korean name is one word, of a last name and a first.
    const pieces = DENSE.test(word) ? [...word] : [word]
    return pieces.some((piece) => told(piece, username) > (goesBy ? told(piece, goesBy) : 0))
  })
}
