import { createElement as h, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LocaleProvider } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleInteractionProvider } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/interaction/_locales'
import { ScopeDetails } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/interaction/ScopeDetails'
import { SuppliedRest } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/interaction/Supplied'
import type { Interaction, ScopeRequest } from '@fairgarden/id/lib/api/schemas'
import type { LanguageTag } from '@fairgarden/id/lib/languages'
import { calendarDay, FEW, linesOf, MOST, within } from '@fairgarden/id/lib/supplied'

/** What the page that asks what a service may see says would be shared, in two languages: one of them written from the right. */

type Account = NonNullable<Interaction['status']['account']>
const CLIENT = { name: 'Procedures', ours: true } as Interaction['spec']['client']
const ACCOUNT = {
  name: 'account-1',
  email: 'rosa@example.com',
  emailVerified: true,
  displayName: 'Rosa Díaz',
  username: 'rosa',
  locale: 'es',
  gender: 'other',
  pronouns: 'ze / zir / zir / zirself',
  phoneNumber: '+1 555 010 0000',
  legalNameVerified: true,
} as Account

const scope = (name: string, more: Partial<ScopeRequest> = {}): ScopeRequest => ({
  name,
  title: name,
  description: '',
  claims: [name],
  sensitive: false,
  required: false,
  source: null,
  available: true,
  reason: null,
  preview: null,
  supplied: null,
  withheld: [],
  previously: null,
  ...more,
})
const supplied = (name: string, value: unknown, more: Partial<ScopeRequest> = {}) => scope(name, { source: 'Members', preview: [], supplied: { [name]: value }, ...more })
const membership = (value: unknown, more?: Partial<ScopeRequest>) => supplied('membership', value, more)

const markup = (locale: LanguageTag, node: ReactNode) =>
  renderToStaticMarkup(h(LocaleProvider, { locale, children: h(LocaleInteractionProvider, { locale, children: node }) }))
const details = (locale: LanguageTag, one: ScopeRequest, account: Account | null = ACCOUNT) => markup(locale, h(ScopeDetails, { scope: one, client: CLIENT, account }))

/** As it is read: without the marks that keep each part in its own direction. */
const textOf = (html: string) =>
  html
    .replace(/<[^>]+>/g, '')
    .replace(/[\u2066-\u2069]/g, '')
    .replaceAll('&quot;', '"')
    .replaceAll('&#x27;', "'")
    .replaceAll('&lt;', '<')
/** What stands between what the scope is and its tags, a line for each thing: each is an element after another. */
const said = (locale: LanguageTag, one: ScopeRequest, account?: Account | null) =>
  details(locale, one, account)
    .split(/<span class="[^"]*tags/)[0]
    .split(/(?<=<\/span>)(?=<span)/)
    .slice(1)
    .map(textOf)

describe('what would be shared', () => {
  const SINCE = '2026-12-30T09:28:16.904Z'
  /** Each claim that the page can show, and its lines in Spanish and in Arabic. */
  const own: [string, ScopeRequest, string[], string[]][] = [
    ['the account ID, which says nothing of them', scope('openid'), [], []],
    ['an email address', scope('email', { preview: ['old@example.com'] }), ['rosa@example.com'], ['rosa@example.com']],
    ['one that others see', scope('email_shown', { preview: [] }), ['rosa@example.com'], ['rosa@example.com']],
    [
      'the profile',
      scope('profile', { preview: ['Rosa Díaz', 'rosa', 'Español', 'other', 'ze / zir / zir / zirself'] }),
      ['Rosa Díaz', 'rosa', 'Idioma: Español', 'Género: Otro', 'Pronombres en inglés: ze / zir / zir / zirself'],
      ['Rosa Díaz', 'rosa', 'اللغة: Español', 'الجنس: غير ذلك', 'الضمائر بالإنجليزية: ze / zir / zir / zirself'],
    ],
    ['the legal name', scope('legal_name', { preview: ['Rosa María Díaz'] }), ['Rosa María Díaz'], ['Rosa María Díaz']],
    ['a phone number', scope('phone', { preview: [] }), ['+1 555 010 0000'], ['+1 555 010 0000']],
    ['one that others see', scope('phone_shown', { preview: [] }), ['+1 555 010 0000'], ['+1 555 010 0000']],
    ['a mailing address', scope('address', { preview: ['12 Elm Street', 'New York, NY 10009'] }), ['12 Elm Street', 'New York, NY 10009'], ['12 Elm Street', 'New York, NY 10009']],
    ['an address that is not there', scope('residential_address', { preview: [] }), ['Todavía no se ha agregado nada.'], ['لم تتم إضافة شيء بعد.']],
    ['access that goes on', scope('offline_access'), [], []],
  ]
  const others: typeof own = [
    [
      'a membership',
      membership({ status: 'active', since: SINCE, roles: ['Tool Committee', 'Secretary'] }),
      ['Miembro desde el 30 de diciembre de 2026', 'Cargos y comités: Tool Committee, Secretary'],
      ['عضوية منذ 30 ديسمبر 2026', 'المناصب واللجان: Tool Committee، Secretary'],
    ],
    ['a member with neither', membership({ status: 'active', roles: [] }), ['Miembro', 'Sin cargos ni comités'], ['عضوية سارية', 'لا مناصب ولا لجان']],
    [
      'one that is new',
      membership({ status: 'probationary', since: '2026-12-01', roles: ['Compost'] }),
      ['Membresía en período de prueba', 'Fecha de ingreso: 1 de diciembre de 2026', 'Cargos y comités: Compost'],
      ['عضوية تحت التجربة', 'تاريخ الانضمام: 1 ديسمبر 2026', 'المناصب واللجان: Compost'],
    ],
    ['one that lapsed', membership({ status: 'lapsed', roles: [] }), ['Membresía vencida', 'Sin cargos ni comités'], ['عضوية منتهية', 'لا مناصب ولا لجان']],
    ['one that is suspended', membership({ status: 'suspended', roles: [] }), ['Membresía suspendida', 'Sin cargos ni comités'], ['عضوية معلّقة', 'لا مناصب ولا لجان']],
    [
      'an advisor',
      membership({ status: 'advisor', since: SINCE, roles: [] }),
      ['Asesoría desde el 30 de diciembre de 2026, sin membresía', 'Sin cargos ni comités'],
      ['دور استشاري منذ 30 ديسمبر 2026، من دون عضوية', 'لا مناصب ولا لجان'],
    ],
    [
      'whoever sets the organization up',
      membership({ status: 'organizer', roles: ['officers'] }),
      ['A cargo de configurar la organización', 'Cuenta como parte de la directiva hasta terminar la configuración'],
      ['إعداد المؤسسة', 'ضمن المسؤولين إلى أن يكتمل الإعداد'],
    ],
    [
      'what is kept back of it, and not that it is nothing',
      membership({ status: 'active', since: SINCE, roles: [] }, { withheld: [{ claim: 'membership.roles', reason: 'Only members see that.' }] }),
      ['Miembro desde el 30 de diciembre de 2026', 'No se comparte: Only members see that.'],
      ['عضوية منذ 30 ديسمبر 2026', 'لن تتم مشاركته: Only members see that.'],
    ],
    [
      'what is kept back of it without a word on why',
      membership({ status: 'active', roles: [], dues: null }, { withheld: [{ claim: 'membership.roles', reason: null }, { claim: 'membership.dues', reason: null }] }),
      ['Miembro', 'Una parte no se comparte, y Members no dice por qué.'],
      ['عضوية سارية', 'لن تتم مشاركة جزء من ذلك، ولم توضح خدمة Members السبب.'],
    ],
    ['somebody that service does not know', membership(null), ['Todavía no se ha agregado nada.'], ['لم تتم إضافة شيء بعد.']],
    ...[false, true].map((required): (typeof own)[number] => [
      `what a service did not answer${required ? ', where it is always shared' : ''}`,
      scope('membership', { source: 'Members', preview: [], supplied: {}, unanswered: true, required }),
      ['Members no respondió, así que esta página no puede mostrar lo que tiene sobre usted. Si lo permite, se compartirá de todos modos.'],
      ['لم تستجب خدمة Members، لذلك لا يمكن لهذه الصفحة عرض ما لديها عنك. ومع ذلك ستتم مشاركته إذا سمحت بذلك.'],
    ]),
    [
      'what nobody here has words for',
      supplied('training', { level: 'gold', since: '2020-01-01', passed: true, badges: [], last: { year: 2020 } }),
      ['level: gold', 'since: 2020-01-01', 'passed: true', 'badges: nada', 'last: year: 2020'],
      ['level: gold', 'since: 2020-01-01', 'passed: true', 'badges: لا شيء', 'last: year: 2020'],
    ],
  ]

  it.each([...own, ...others])('is said in the language of the page: %s', (_, one, spanish, arabic) => {
    expect(said('es', one)).toEqual(spanish)
    expect(said('ar', one)).toEqual(arabic)
  })

  it('is an address only once it is verified, and says until when it is not', () => {
    const unverified = { ...ACCOUNT, emailVerified: false }
    expect(said('es', scope('email', { preview: ['rosa@example.com'] }), unverified)).toEqual(['No se compartirá hasta que abra el enlace que enviamos a rosa@example.com.'])
    expect(said('ar', scope('email', { preview: ['rosa@example.com'] }), unverified)).toEqual(['لن تتم المشاركة قبل فتح الرابط الذي أرسلناه إلى rosa@example.com.'])
  })

  it('keeps each word that is not the page’s in a language and direction of its own', () => {
    const html = details('ar', membership({ status: 'active', roles: ['Tool Committee'], note: 'hi' }, { withheld: [{ claim: 'membership.dues', reason: 'Those stay with the treasurer.' }] }))
    for (const words of ['Tool Committee', 'Those stay with the treasurer.']) expect(html).toContain(`<bdi lang="">${words}</bdi>`)
    expect(html).toMatch(/<bdi lang=""[^>]*>note: hi<\/bdi>/)
    expect(details('ar', supplied('training', null, { available: false, reason: 'Only the officers may.' }))).toContain('<bdi lang="">Only the officers may.</bdi>')
    expect(details('ar', scope('phone'))).toMatch(/<bdi [^>]*dir="ltr"[^>]*>\+1 555 010 0000<\/bdi>/)
    expect(details('ar', scope('profile'))).toMatch(/<bdi [^>]*lang="es"[^>]*>Español<\/bdi>/)
  })

  it('says whose it is in the language of the page, and nothing of it that was not asked for', () => {
    const one = supplied('training', { level: 'gold' }, { description: 'Details Members keeps about you.' })
    expect(textOf(details('es', one))).toMatch(/^Lo que Members guarda sobre usted\.level: gold/)
    expect(said('es', { ...one, supplied: {}, available: false, reason: null })).toEqual(['La política de la organización no lo permite.'])
  })
})

describe('what another service says', () => {
  const lines = (one: ScopeRequest) => linesOf(one).map((line) => (line.says === 'plain' ? `${line.name}=${line.value}` : line))

  const SECONDS = 1_798_000_000

  it('is shown by its plain name where it is of another shape than it should be, and takes nothing else with it', () => {
    expect(lines(membership({ status: 'honorary', since: 'spring', roles: 'Secretary', dues: 40 }))).toEqual(['status=honorary', 'since=spring', 'roles=Secretary', 'dues=40'])
    expect(lines(membership({ status: ['active'], since: SECONDS, roles: ['Secretary', 7] }))).toEqual(['status=active', `since=${SECONDS}`, 'roles=Secretary, 7'])
    expect(lines(membership({ status: 'active', since: '2026-13-45T00:00:00Z', roles: ['Secretary'] }))).toEqual([{ says: 'standing', standing: 'active' }, 'since=2026-13-45T00:00:00Z', { says: 'holds', names: ['Secretary'] }])
    // A day that there is not is no day after it.
    for (const since of ['2026-02-30', '2026-02-30T00:00:00Z', '2026-12-30T24:00:00Z', '2025-02-29', '2026-04-31T09:00:00+02:00']) expect(lines(membership({ status: 'suspended', since })), since).toEqual([{ says: 'standing', standing: 'suspended' }, `since=${since}`])
    for (const since of ['2028-02-29', '2026-12-31T23:59:59Z', '2026-01-01T00:30:00+14:00']) expect(lines(membership({ status: 'active', since })), since).toEqual([{ says: 'standing', standing: 'active', since }])
    expect(lines(membership({ status: null, since: null }))).toEqual([])
    expect(lines(membership('active'))).toEqual(['membership=active'])
    expect(lines(membership({}))).toEqual(['membership=null'])
  })

  it('goes by the name of its claim where a scope has several, or one by another name', () => {
    expect(lines(scope('training', { claims: ['level', 'badges'], supplied: { level: 'gold', badges: { first: 'saw' } } }))).toEqual(['level=gold', 'badges: first=saw'])
    expect(lines(scope('training', { claims: ['badges'], supplied: { badges: { first: 'saw' } } }))).toEqual(['badges: first=saw'])
    expect(lines(scope('training', { claims: ['training'], supplied: { training: { first: 'saw' } } }))).toEqual(['first=saw'])
  })

  it('is said to be nothing where another claim is something, and it is not kept back', () => {
    const of = (supplied: Record<string, unknown>, ...withheld: ScopeRequest['withheld']) => lines(scope('training', { claims: ['level', 'score', 'badges'], supplied, withheld }))
    expect(of({ level: 'gold', score: null, badges: [] })).toEqual(['level=gold', 'score=null', 'badges=null'])
    expect(of({ level: null, score: null })).toEqual([])
    expect(of({ level: 'gold', score: null }, { claim: 'score', reason: 'Private.' })).toEqual(['level=gold', { says: 'withheld', reason: 'Private.' }])
    expect(of({ level: 'gold', badges: { first: null, last: null } }, { claim: 'badges.first', reason: null }, { claim: 'score', reason: null })).toEqual(['level=gold', 'badges: last=null', { says: 'withheld', reason: null }])
  })

  it('is taken apart so far, and shown as it was sent from there', () => {
    expect(lines(supplied('deep', { a: { b: { c: { d: { e: { f: 1 } } } } } }))).toEqual(['a: b: c: d: e={"f":1}'])
    expect(lines(supplied('list', { all: [{ id: 1 }, 'two'] }))).toEqual(['all=[{"id":1},"two"]'])
  })

  it('is on one calendar day where it says a day, and not where it says a moment', () => {
    for (const at of ['2026-12-30', '2026-12-30T00:00Z', '2026-12-30T00:00:00.000Z', '2026-12-30T00:00:00+00:00', '2026-12-30T00:00-00:00']) expect(calendarDay(at), at).toBe('2026-12-30')
    expect(['2026-12-30T09:28:16.904Z', '2026-12-30T00:00:00+02:00', '2026-12-30T00:00:00.001Z'].map(calendarDay)).toEqual([undefined, undefined, undefined])
  })

  it('takes no more room than there is, says so, and has all of it under that', () => {
    const many = supplied('training', Object.fromEntries(Array.from({ length: 20 }, (_, index) => [`course${index}`, 'passed'])))
    expect(said('es', many)).toEqual([...Array.from({ length: FEW.lines }, (_, index) => `course${index}: passed`), 'Y 12 más'])
    expect(said('ar', many).at(-1)).toBe('وغير ذلك: 12')
    const rest = textOf(markup('es', h(SuppliedRest, { scope: many })))
    expect(rest).toMatch(/^Mostrar todo lo de Members/)
    expect(rest).toContain('course19: passed')
    expect(rest).not.toContain('Hay más')
    expect(markup('es', h(SuppliedRest, { scope: supplied('training', { level: 'gold' }) }))).toBe('')

    const long = supplied('training', { note: 'x'.repeat(5_000) })
    const [line] = said('es', long)
    expect(line).toMatch(/^note: x+…$/)
    expect(line.length).toBeLessThanOrEqual(FEW.letters + 3)
    expect(textOf(markup('es', h(SuppliedRest, { scope: long })))).toContain('Hay más, pero no cabe en esta página.')
  })

  it('is never more than a page can take, whatever it sends', () => {
    const endless = [
      Object.fromEntries(Array.from({ length: 50_000 }, (_, index) => [`n${index}`, 'x'.repeat(100)])),
      { ['x'.repeat(100_000)]: 'x'.repeat(100_000) },
      { roles: Array.from({ length: 100_000 }, () => '') },
      { roles: Array.from({ length: 100_000 }, () => 'Compost') },
    ]
    for (const value of endless) {
      const { lines: shown, isAll } = within(linesOf(membership(value)), MOST)
      expect(isAll).toBe(false)
      expect(JSON.stringify(shown).length).toBeLessThan(MOST.lines * (MOST.letters + 100))
      expect(details('es', membership(value)).length).toBeLessThan(20_000)
    }
  })

  it('is not cut in the middle of a letter', () => {
    const [line] = within(linesOf(supplied('note', `x${'🌱'.repeat(1_000)}`)), FEW).lines
    expect(line).toMatchObject({ says: 'plain', value: expect.stringMatching(/^x(?:🌱)+…$/u) })
  })
})
