import * as z from 'zod'
import { GENDERS, PRONOUN_SET } from '@fairgarden/id/lib/gender'
import { LANGUAGE_TAGS } from '@fairgarden/id/lib/languages'
import { NAME_LENGTH } from '@fairgarden/id/lib/preferred-name'
import { MOST_LETTERS } from '@fairgarden/id/lib/server/position-names'
import { TAG_COLORS } from '@fairgarden/id/lib/tag/colors'
import { MOST_AT_A_TIME } from '@fairgarden/id/lib/tag/size'
import { FURTHEST, MOST_CARDS, PAPER, QUARTERS } from '@fairgarden/id/lib/tag/trays'
import { GROUP_VERSION } from './group.ts'

/**
 * Every object the REST API sends or accepts, as Zod schemas. They validate
 * requests on the server, generate the OpenAPI document, and give the pages
 * their types — import them with `import type` from a client component.
 *
 * The shapes follow Kubernetes: `metadata` says which object it is, `spec` is
 * what the caller may set, and `status` is what the service observed. A
 * collection is a `<Kind>List` of `items`, and every error is a `Status`.
 */

export const registry = z.registry<{ id: string; description?: string }>()

const define = <T extends z.ZodType>(id: string, description: string, schema: T): T => {
  ;(schema as z.ZodType).register(registry, { id, description })
  return schema
}

const apiVersion = z.literal(GROUP_VERSION)
const timestamp = z.string().describe('RFC 3339 date and time')

export const ObjectMeta = define(
  'ObjectMeta',
  'Identifies an object.',
  z.object({
    name: z.string(),
    creationTimestamp: timestamp.optional(),
    resourceVersion: z
      .string()
      .optional()
      .describe('Changes whenever the object does. Send it back to refuse overwriting a newer one.'),
  })
)

export const ListMeta = define(
  'ListMeta',
  'Describes a list.',
  z.object({
    resourceVersion: z.string().optional(),
    continue: z.string().optional().describe('There is more: send it back as `?continue=` for what comes after. Only in a list that is given in pages'),
    remainingItemCount: z.int().optional().describe('How many that is'),
  })
)

export const StatusReason = z.enum([
  'BadRequest',
  'Unauthorized',
  'Forbidden',
  'NotFound',
  'AlreadyExists',
  'Conflict',
  'Gone',
  'Invalid',
  'Expired',
  'TooManyRequests',
  'MethodNotAllowed',
  'NotAcceptable',
  'UnsupportedMediaType',
  'InternalError',
  'ServiceUnavailable',
])

export const StatusCause = z.object({
  field: z.string().optional(),
  reason: z.string().optional(),
  message: z.string().optional(),
})

export const Status = define(
  'Status',
  'The outcome of a request that returns no object, and every error.',
  z.object({
    apiVersion: z.literal('v1'),
    kind: z.literal('Status'),
    metadata: z.object({}),
    status: z.enum(['Success', 'Failure']),
    message: z.string().optional(),
    reason: StatusReason.optional(),
    code: z.number().int(),
    details: z
      .object({
        name: z.string().optional(),
        group: z.string().optional(),
        kind: z.string().optional(),
        causes: z.array(StatusCause).optional(),
        retryAfterSeconds: z.number().int().optional(),
      })
      .optional(),
  })
)

export const Issuer = define(
  'Issuer',
  'This service, as it presents itself.',
  z.object({
    name: z.string(),
    url: z.string(),
    preview: z
      .boolean()
      .describe('Whether this is a preview, at a domain that goes away. A passkey made here goes with it, so do not suggest adding one'),
  })
)

export const BrandImage = define(
  'BrandImage',
  'One picture of a logo, and its size, for the room it takes to be known before it loads.',
  z.object({ url: z.string(), width: z.number(), height: z.number() })
)

export const BrandLogo = define(
  'BrandLogo',
  'A logo, as a page shows it.',
  z.object({
    light: BrandImage,
    dark: BrandImage.nullable().describe('For dark pages, where the light one does not do'),
  })
)

export const Brand = define(
  'Brand',
  'How a site presents itself, or a service on it.',
  z.object({
    apiVersion,
    kind: z.literal('Brand'),
    metadata: ObjectMeta,
    spec: z.object({
      displayName: z.string().describe('What the site is called'),
      logo: BrandLogo.nullable().describe('Null where there is none, and the name is shown alone'),
    }),
  })
)

const text = (max: number, tooLong?: string) => z.string().trim().min(1).max(max, tooLong)

export const Address = define(
  'Address',
  'A postal address. `formatted` is derived from the other parts.',
  z.object({
    streetAddress: text(500).optional().describe('Every line before the locality'),
    locality: text(200).optional(),
    region: text(200).optional(),
    postalCode: text(40).optional(),
    country: text(100).optional(),
    formatted: z.string().optional().describe('Read only'),
  })
)

export const Locale = define(
  'Locale',
  'A language this service speaks, as a BCP 47 tag.',
  z.enum(LANGUAGE_TAGS)
)

const gender = z.enum(GENDERS).nullable().describe('For languages that agree with it. Null when they prefer not to share it')

const pronouns = z
  .string()
  .max(80)
  .regex(PRONOUN_SET, 'Write four forms with “ / ” between them, like they / them / their / themself.')
  .nullable()
  .describe(
    'To write about them in English: subject, object, possessive and reflexive, as `they / them / their / themself`. Kept only with the gender `other`. Services are told a set for everyone: the usual ones for `male` and `female`, and `they` for anyone who has not said'
  )

const personName = z.string().trim().min(1).max(NAME_LENGTH, `Use ${NAME_LENGTH} characters or fewer.`).nullable()
const legalName = personName.describe('Their name as it is on official documents. With a `preferredName`, no service is told it but by the `legal_name` scope')
const preferredName = personName.describe('What they would rather be called, where they gave one')
const displayName = z.string().nullable().describe('What they are shown by: `preferredName`, or else `legalName`')
/** What somebody else can check, as the API names each. */
export const DETAILS = ['LegalName', 'PreferredName', 'MailingAddress', 'ResidentialAddress'] as const
export type DetailName = (typeof DETAILS)[number]
const detail = z.enum(DETAILS)
/** And what can be asked about: those, and a username where there is none by somebody's name. */
export const ASKED = [...DETAILS, 'Username'] as const
export type AskedName = (typeof ASKED)[number]
const asked = z.enum(ASKED)
const username = z
  .string()
  .nullable()
  .describe('What an address has for them, as in `members.example.org/maya-o`. Made of the name they go by, and another whenever that is: nobody sets it. Null where they have none')
/** Why somebody has no username. */
export const USERNAME_HELD = ['NoName', 'Unproven', 'LegalName', 'Taken', 'NotMade', 'TooMany', 'TooManyTries', 'Unavailable'] as const
const usernameHeld = z
  .object({
    reason: z
      .enum(USERNAME_HELD)
      .describe(
        '`NoName`: they gave none yet. `Unproven`: their email address is not verified. `LegalName`: it would show their legal name, so they say whether it may. `Taken`: somebody has it or had it, or it is a page of a service; which of those is not said. `NotMade`: none can be made of the name they go by. `TooMany`: they had too many to be given another by changing their name. `TooManyTries`: they tried so many that were taken that nobody looks whether this one is until `retryAfterTimestamp`, and then it is by itself. `Unavailable`: it could not be found out just now'
      ),
    username: z.string().nullable().describe('The one they would have. With `Unproven` nobody looked whether it is taken, and it is null where it would show their legal name'),
    retryAfterTimestamp: timestamp.optional().describe('Of `TooManyTries`'),
  })
  .nullable()
  .describe('What stands in the way, where they have no username; everything else goes on without. A name they would rather go by settles it, or a `DetailRequest` of `Username`. Null as well as `username` for somebody who has not started to join: nobody has one before that')
const onNameTag = z.boolean().describe('Whether it is locked as it is on their name tag. Otherwise somebody checked it, and it is locked to stay so')
const locks = z
  .array(z.object({ detail, since: timestamp, onNameTag }))
  .describe(
    'Which details are locked: a change to one is refused, and asked for with a `DetailRequest`. The lock on a preferred name is on the name they go by, so it holds for their legal name as well where they have no other. What is shared with whom is theirs to change all the same'
  )
const checked = (what: string) => z.boolean().describe(`Whether somebody checked \`${what}\`, as it reads now. Nothing sent here says so`)
const verified = {
  legalNameVerified: checked('legalName'),
  preferredNameVerified: checked('preferredName'),
  mailingAddressVerified: checked('mailingAddress'),
  residentialAddressVerified: checked('residentialAddress'),
}

export const AccountSpec = define(
  'AccountSpec',
  'What a person tells this service about themselves.',
  z.object({
    legalName,
    preferredName,
    gender,
    pronouns,
    locale: Locale.nullable().describe('The language they prefer, which a browser may still show another than'),
    phoneNumber: z
      .string()
      .trim()
      .regex(/^\+?[0-9][0-9 ().-]{3,30}$/, 'Enter a phone number, like +1 555 010 0000')
      .nullable(),
    mailingAddress: Address.nullable(),
    residentialAddress: Address.nullable(),
  })
)

export const Account = define(
  'Account',
  'A person. Only they can see or change it, but for a detail that somebody who may is asked to check: see `DetailReview`.',
  z.object({
    apiVersion,
    kind: z.literal('Account'),
    metadata: ObjectMeta,
    spec: AccountSpec,
    status: z.object({
      displayName,
      ...verified,
      locks,
      username,
      usernameHeld,
      email: z.string(),
      emailVerified: z.boolean(),
    }),
  })
)

const request = <K extends string, S extends z.ZodType>(kind: K, spec: S) =>
  z.object({
    apiVersion: apiVersion.optional(),
    kind: z.literal(kind).optional(),
    metadata: z.object({ name: z.string().optional() }).optional(),
    spec,
  })

export const AccountUsernameCreate = define(
  'AccountUsernameCreate',
  'Have the username that they were shown: by going by another name, or by saying that it may show their legal name.',
  request(
    'AccountUsername',
    z.object({
      username: z.string().min(1).describe('As they were shown it: where theirs would be another by now, nothing is changed'),
      preferredName: preferredName.optional().describe('The name to go by for it, kept only if they get it. Null to go by their legal name; left out, what is there stays'),
      showsLegalName: z.boolean().optional().describe('They know that it shows their legal name to anybody who sees the address. Needed where it does'),
    })
  )
)

export const AccountPatch = define(
  'AccountPatch',
  'A JSON merge patch (RFC 7386) of an Account: `null` removes a field.',
  z.object({
    metadata: z.object({ resourceVersion: z.string().optional() }).optional(),
    spec: z.record(z.string(), z.unknown()).optional(),
  })
)

export const RegistrationCredential = define(
  'RegistrationCredential',
  "What the browser's `navigator.credentials.create()` returned, as JSON.",
  z.looseObject({
    id: z.string(),
    rawId: z.string(),
    type: z.literal('public-key'),
    response: z.looseObject({ clientDataJSON: z.string(), attestationObject: z.string() }),
  })
)

export const AuthenticationCredential = define(
  'AuthenticationCredential',
  "What the browser's `navigator.credentials.get()` returned, as JSON.",
  z.looseObject({
    id: z.string(),
    rawId: z.string(),
    type: z.literal('public-key'),
    response: z.looseObject({
      clientDataJSON: z.string(),
      authenticatorData: z.string(),
      signature: z.string(),
    }),
  })
)

export const Passkey = define(
  'Passkey',
  "One of a person's passkeys.",
  z.object({
    apiVersion,
    kind: z.literal('Passkey'),
    metadata: ObjectMeta,
    spec: z.object({ displayName: text(100) }),
    status: z.object({
      domain: z.string().nullable().describe('The domain it was made on, the only one it works on; null for one made before that was kept, until it is next used'),
      worksHere: z.boolean().describe('Whether it works on this domain. If not, it is still a way in to the account on its own'),
      deviceType: z.enum(['singleDevice', 'multiDevice']),
      backedUp: z.boolean(),
      transports: z.array(z.string()),
      lastUsedTimestamp: timestamp.nullable(),
    }),
  })
)

export const PasskeyList = define(
  'PasskeyList',
  'A list of passkeys.',
  z.object({
    apiVersion,
    kind: z.literal('PasskeyList'),
    metadata: ListMeta,
    items: z.array(Passkey),
  })
)

const preferred = {
  locale: Locale.optional().describe('A language they chose in this sign-in, kept as the one they prefer'),
}

export const PasskeyCreate = define(
  'PasskeyCreate',
  'Register a passkey, answering a PasskeyChallenge made for registering.',
  request(
    'Passkey',
    z.object({ displayName: text(100).optional(), credential: RegistrationCredential })
  )
)

export const PasskeyPatch = define(
  'PasskeyPatch',
  'A JSON merge patch of a Passkey.',
  z.object({ spec: z.object({ displayName: text(100) }) })
)

export const PasskeyChallengeCreate = define(
  'PasskeyChallengeCreate',
  'Ask for the options to pass to the browser.',
  request('PasskeyChallenge', z.object({ purpose: z.enum(['Authenticate', 'Register']) }))
)

export const PasskeyChallenge = define(
  'PasskeyChallenge',
  'Options for `navigator.credentials`, good for one attempt.',
  z.object({
    apiVersion,
    kind: z.literal('PasskeyChallenge'),
    metadata: ObjectMeta,
    spec: z.object({ purpose: z.enum(['Authenticate', 'Register']) }),
    status: z.object({
      options: z.record(z.string(), z.unknown()).describe('PublicKeyCredential options, as JSON'),
      expiresTimestamp: timestamp,
    }),
  })
)

export const ClientInfo = define(
  'ClientInfo',
  'A service that signs people in with this one.',
  z.object({
    id: z.string(),
    name: z.string(),
    uri: z.string().nullable(),
    ours: z.boolean().describe('Whether the organization runs it. Such a service keeps the name of a person with what they did there, whatever it is told later'),
    logo: BrandLogo.nullable().optional().describe('Its own, in a list of them; null for one that has none'),
  })
)

export const Grant = define(
  'Grant',
  "What a person has agreed to share with a service. Deleting it removes the service's access.",
  z.object({
    apiVersion,
    kind: z.literal('Grant'),
    metadata: ObjectMeta,
    spec: z.object({
      clientId: z.string(),
      scopes: z.array(z.string()),
      rejectedScopes: z.array(z.string()),
    }),
    status: z.object({
      client: ClientInfo,
      shared: z
        .array(z.object({ name: z.string(), title: z.string() }))
        .describe('The granted scopes, as a person would read them'),
    }),
  })
)

export const GrantList = define(
  'GrantList',
  'A list of grants.',
  z.object({ apiVersion, kind: z.literal('GrantList'), metadata: ListMeta, items: z.array(Grant) })
)

export const Session = define(
  'Session',
  'Who is signed in to this service in this browser, if anyone. `current` is the only one.',
  z.object({
    apiVersion,
    kind: z.literal('Session'),
    metadata: ObjectMeta,
    status: z.object({
      authenticated: z.boolean(),
      account: z
        .object({
          name: z.string(),
          email: z.string(),
          emailVerified: z.boolean(),
          displayName,
          ...verified,
          passkeys: z.number().int().describe('How many they have that work on this domain, so a page can tell what is missing before it asks for more'),
          passkeysElsewhere: z.number().int().describe('How many more they have, for other domains'),
        })
        .nullable(),
      issuer: Issuer,
      signInUrl: z.string(),
      signOutUrl: z.string().nullable(),
      homeUrl: z.string().nullable().describe('The first page of the service that keeps the members, where the site has one and somebody is signed in: from there they find every other'),
    }),
  })
)

export const ScopeRequest = define(
  'ScopeRequest',
  'A scope a service asked for, as a person is asked to agree to it.',
  z.object({
    name: z.string(),
    title: z.string(),
    description: z.string(),
    claims: z.array(z.string()),
    sensitive: z.boolean().describe('Never agreed to on the person’s behalf'),
    required: z
      .boolean()
      .describe('Shared by signing in at all: the account ID, and whatever the service was enrolled as being no use without'),
    source: z.string().nullable().describe('The service that supplies it, when not this one'),
    available: z.boolean().describe('Whether policy lets this service have it at all'),
    reason: z
      .string()
      .nullable()
      .describe('Why policy keeps it from this service, in words to show the person. Null where it is available, and where the policy does not say'),
    preview: z.array(z.string()).nullable().describe('What would be shared, where known, as lines of plain text. Of another service, by the names it has for things; and then `Not shared: `, for each that was kept back'),
    supplied: z
      .record(z.string(), z.unknown())
      .nullable()
      .describe('What the service that supplies it says of the person, claim by claim, as the service that asks would be told it: another’s data, in whatever shape it is. Null where this service keeps it'),
    withheld: z
      .array(
        z.object({
          claim: z.string().describe('What was kept back: a claim, or a part of one, as `membership.roles`'),
          reason: z.string().nullable().describe('Why, in the words of that service or of the organization’s documents, and in their language. Null where it gives none'),
        })
      )
      .describe('What the service that supplies it keeps back. Empty where that is nothing, and where this service keeps it'),
    unanswered: z
      .boolean()
      .optional()
      .describe('Whether the service that supplies it did not answer in time, so that what it has is not known: `supplied` and `preview` are empty then. It is asked again when the data is given out, so all that it has is shared if the person allows it. Ask for the interaction again to ask it again. Left out where this service keeps it'),
    previously: z
      .enum(['granted', 'refused'])
      .nullable()
      .describe('What the person answered last time, when the service asks again'),
  })
)

export const InteractionPhase = z.enum([
  'LoginRequired',
  'Authenticated',
  'ConsentRequired',
  'Completed',
  'Aborted',
  'Restarted',
])

export const Interaction = define(
  'Interaction',
  'A sign-in in progress, bound to the browser that started it.',
  z.object({
    apiVersion,
    kind: z.literal('Interaction'),
    metadata: ObjectMeta,
    spec: z.object({
      prompt: z.enum(['login', 'consent']),
      issuer: Issuer,
      client: ClientInfo,
      loginHint: z.string().nullable(),
      scopes: z.array(z.string()).describe('Every scope the service asked for'),
    }),
    status: z.object({
      phase: InteractionPhase.describe('`Restarted`: who had signed in to it has not any more, and whoever follows `returnTo` is asked again, in another one'),
      passkeySignIn: z
        .boolean()
        .describe('Whether to offer signing in with a passkey: somebody has to sign in, and there are passkeys for this domain'),
      site: z
        .object({
          stage: z
            .enum(['Unopened', 'Opening', 'SetUp'])
            .describe('`Unopened`: nobody has an account here yet. `Opening`: whoever opened it is setting it up, and nobody else can have one, but with the key where it is still asked. `SetUp`: anybody can'),
          setupKey: z
            .enum(['Asked', 'Missing', 'NotAsked'])
            .describe('Whether a new account takes the key this site is opened with: the first one, and one in its place until whoever opened it has verified their address. `Missing` where whoever runs it has set none'),
        })
        .describe('Whether somebody new can have an account'),
      account: z
        .object({
          name: z.string(),
          email: z.string(),
          emailVerified: z.boolean(),
          legalName,
          preferredName,
          displayName,
          username,
          usernameHeld,
          ...verified,
          locks,
          phoneNumber: z.string().nullable(),
          gender,
          pronouns,
          locale: Locale.nullable(),
          passkeys: z.number().int().describe('How many they have that work on this domain'),
          signedInWith: z
            .enum(['Passkey', 'Email'])
            .nullable()
            .describe('How they signed in just now; null for an account just made, or once that is done'),
          passkeysRemoved: z
            .boolean()
            .describe(
              'Whether proving the address just now took away passkeys added before anyone had. Say so, and offer to add another'
            ),
        })
        .nullable(),
      emailChallenge: z
        .object({
          email: z.string(),
          expiresTimestamp: timestamp,
          resendAfterTimestamp: timestamp.describe('When another can be sent'),
          mockMailbox: z
            .string()
            .nullable()
            .describe('Where to read the email, when email is mocked for local development'),
        })
        .nullable(),
      consent: z
        .object({
          showing: z
            .boolean()
            .describe('Whether all it asks is what the service may show the other people who use it: they set out to show it, and are not signing in'),
          legalName: z
            .enum(['Private', 'Asked', 'Required', 'Allowed'])
            .describe('What becomes of their legal name: the service does not get it, asks for it here, always gets it, or was allowed it before and is not asking'),
          scopes: z.array(ScopeRequest),
        })
        .nullable(),
      returnTo: z.string().nullable().describe('Where to send the browser next'),
    }),
  })
)

const email = z.email().max(254)

export const IdentificationCreate = define(
  'IdentificationCreate',
  'Say who is signing in, by their email address.',
  request(
    'Identification',
    z.object({
      email,
      setupKey: z.string().max(200).optional().describe('What a new site is opened with, for the first account on it: `status.site` of the sign-in says when'),
    })
  )
)

export const Identification = define(
  'Identification',
  'What someone has to do next to sign in.',
  z.object({
    apiVersion,
    kind: z.literal('Identification'),
    metadata: ObjectMeta,
    spec: z.object({ email: z.string() }),
    status: z.object({
      next: z
        .enum(['Passkey', 'EmailCode', 'SetUp'])
        .describe(
          '`Passkey`: their account has one that works on this domain, so ask the browser for it; email them a code if that fails. `EmailCode`: it has none, so a code was sent. `SetUp`: there was no account, so now there is, and they are signed in to it.'
        ),
      resendAfterTimestamp: timestamp.nullable().describe('When another code can be sent, where one was'),
    }),
  })
)

export const EmailChallengeCreate = define(
  'EmailChallengeCreate',
  'Email a sign-in code and link.',
  request('EmailChallenge', z.object({ email }))
)

export const EmailVerificationCreate = define(
  'EmailVerificationCreate',
  "Email a link that proves an account's address, first changing it if another is given.",
  request('EmailChallenge', z.object({ email: email.optional() }))
)

export const EmailProofCreate = define(
  'EmailProofCreate',
  "Prove an account's address, with the token from the link sent to it.",
  request('EmailProof', z.object({ token: z.string().min(20).max(200) }))
)

export const EmailChallenge = define(
  'EmailChallenge',
  'An email that was sent, to sign in or to prove an address.',
  z.object({
    apiVersion,
    kind: z.literal('EmailChallenge'),
    metadata: ObjectMeta,
    spec: z.object({ email: z.string() }),
    status: z.object({ expiresTimestamp: timestamp, resendAfterTimestamp: timestamp }),
  })
)

export const LoginCreate = define(
  'LoginCreate',
  'Prove who is signing in: the emailed code, the emailed link, or a passkey.',
  request(
    'Login',
    z.discriminatedUnion('method', [
      z.object({ method: z.literal('EmailCode'), code: z.string().trim().regex(/^\d{6}$/), ...preferred }),
      z.object({ method: z.literal('EmailLink'), token: z.string().min(20).max(200), ...preferred }),
      z.object({ method: z.literal('Passkey'), credential: AuthenticationCredential, ...preferred }),
    ])
  )
)

export const ConsentCreate = define(
  'ConsentCreate',
  'The scopes a person agreed to share. Any other requested scope is refused.',
  request('Consent', z.object({ scopes: z.array(z.string()) }))
)

export const MockMessage = define(
  'MockMessage',
  'An email the mock transport would have sent.',
  z.object({
    apiVersion,
    kind: z.literal('MockMessage'),
    metadata: ObjectMeta,
    spec: z.object({ to: z.string(), subject: z.string(), text: z.string(), html: z.string() }),
  })
)

export const MockMessageList = define(
  'MockMessageList',
  'A list of mock emails, newest first.',
  z.object({
    apiVersion,
    kind: z.literal('MockMessageList'),
    metadata: ListMeta,
    items: z.array(MockMessage),
  })
)

const detailValue = z.object({
  name: personName.optional().describe('Of a `LegalName`, a `PreferredName` or a `Username`'),
  address: Address.nullable().optional().describe('Of a `MailingAddress` or a `ResidentialAddress`'),
})
const how = {
  method: z
    .enum(['Letter', 'OfficialMail', 'IdentityDocument', 'VoidedCheck', 'Payment', 'InUse', 'InPerson', 'Other'])
    .describe(
      'How it was checked, which has to fit the detail. A `LegalName`: `IdentityDocument`, `VoidedCheck` or `Payment`. A `MailingAddress`: `Letter`, with a word in it that they told back. A `ResidentialAddress`: `IdentityDocument`, or `OfficialMail` that came to them there. A `PreferredName`: `InUse`, people here call them that, or `InPerson`, they said so. `Other` is of any of them'
    ),
  otherMethod: text(200, 'Use 200 characters or fewer.').optional().describe('Of `Other`, and needed there: which way, in words'),
}
const decision = z
  .object({
    outcome: z.enum(['Verified', 'Corrected', 'Accepted', 'TurnedDown', 'Refused', 'Given']).describe('`TurnedDown` is of a check that did not settle it, and `Refused` of a change that was not made'),
    by: z.string().nullable().describe('The name whoever it was goes by; null for somebody who has no account here any more'),
    timestamp,
  })
const locked = {
  lockedTimestamp: timestamp.nullable(),
  lockName: z.string().nullable().describe('The `DetailLock` it is locked with, for lifting it'),
  lockVersion: z.string().nullable().describe('The `resourceVersion` of that'),
}
const lock = z.boolean().optional().describe('Lock it with that, or unlock it. Left out, it stays as it is')
const person = z.string().nullable().describe('The name they go by; null for somebody who has given none')

export const DetailRequest = define(
  'DetailRequest',
  'What a person asks of one of their own details: that somebody checks it as it is, or, of a locked one, that it is changed. Of a `Username`: that somebody gives them one.',
  z.object({
    apiVersion,
    kind: z.literal('DetailRequest'),
    metadata: ObjectMeta,
    spec: z.object({
      detail: asked,
      change: detailValue.nullable().describe('What it would be, while that waits: `null` in it is to take the detail away. Null for one that asks for a check, and once it is decided'),
    }),
    status: z.object({
      phase: z.enum(['Waiting', 'Verified', 'Corrected', 'Accepted', 'TurnedDown', 'Refused', 'Given']).describe('Why one was turned down or refused is in its `DetailEvent`'),
      decidedTimestamp: timestamp.nullable(),
    }),
  })
)

export const DetailRequestList = define(
  'DetailRequestList',
  'What a person asked of each of their details, last.',
  z.object({ apiVersion, kind: z.literal('DetailRequestList'), metadata: ListMeta, items: z.array(DetailRequest) })
)

export const DetailRequestCreate = define(
  'DetailRequestCreate',
  'Ask for a detail to be checked, or with `change`, for a locked one to be changed. What is there stays until somebody accepts it. Or ask for a `Username`, where the one of your name is taken.',
  request('DetailRequest', z.object({ detail: asked, change: detailValue.optional() }))
)

export const DetailEvent = define(
  'DetailEvent',
  'Something that somebody else did to one of a person’s details. What the detail read is not in it.',
  z.object({
    apiVersion,
    kind: z.literal('DetailEvent'),
    metadata: ObjectMeta,
    spec: z.object({
      detail: asked,
      act: z
        .enum(['Verified', 'Corrected', 'Accepted', 'TurnedDown', 'Refused', 'Given', 'Locked', 'Unlocked'])
        .describe('`Refused` is of a change they asked for: the detail stays as it was, verified or not. `Given` is of a username'),
      by: person.describe('The name whoever did it goes by; null for somebody who has no account here any more'),
      reason: z.string().nullable().describe('Why it was turned down, refused or unlocked, in their words'),
      otherMethod: z.string().nullable().describe('Of a check by another way than the ones there are: which, in their words. For as long as that is the last time it was checked'),
    }),
  })
)

export const DetailEventList = define(
  'DetailEventList',
  'What others did to a person’s details, the last first.',
  z.object({ apiVersion, kind: z.literal('DetailEventList'), metadata: ListMeta, items: z.array(DetailEvent) })
)

export const DetailAccess = define(
  'DetailAccess',
  'Which details of other people the signed-in person may do something about, by the organization’s documents and their roles in it. For which pages to offer: every act is asked about again. `current` is the only one.',
  z.object({
    apiVersion,
    kind: z.literal('DetailAccess'),
    metadata: ObjectMeta,
    status: z.object({
      known: z.boolean().describe('Whether that can be told now. It cannot where the service that keeps the roles does not answer, or there is none: then nobody may do any of it'),
      verify: z.array(detail).describe('Which they may say were checked, once the person asked'),
      correct: z.array(detail).describe('Which they may put right without being asked'),
      unlock: z.array(detail).describe('Which they may lock, and those they may only unlock that are locked now: for whether there is a list to look at'),
      waiting: z.int().describe('How many requests wait of those they may say were checked: whoever may check a `PreferredName` answers for a `Username` as well'),
      unproven: z.boolean().describe('They may do nothing of it before their own email address is verified, and could then'),
      nameTags: z.boolean().describe('Whether they may make name tags: they may say that a `PreferredName` was checked, and a service keeps the membership'),
      positions: z.boolean().describe('Whether they may look after who holds which position'),
    }),
  })
)

const nameTag = z
  .object({ username: z.string(), person: z.string() })
  .nullable()
  .describe('What a name tag would be made of, for whoever may make them, where this person has a username. Null otherwise')

const reviewOf = {
  detail: asked,
  person,
  asks: z.enum(['Check', 'Change']).describe('`Change` is of a locked detail'),
}

export const DetailReview = define(
  'DetailReview',
  'A `DetailRequest` as whoever may check that detail is shown it: that one detail of that one person, as it is now.',
  z.object({
    apiVersion,
    kind: z.literal('DetailReview'),
    metadata: ObjectMeta,
    spec: z.object({
      ...reviewOf,
      value: detailValue.nullable().describe('What it reads; null once the request is decided, which needs it no more. Of a `Username`, the one that their name makes and that is taken; null in it where their name makes none'),
      change: detailValue.nullable().describe('What it would be, for one that asks for a change'),
    }),
    status: z.object({
      phase: z.enum(['Waiting', 'Verified', 'Corrected', 'Accepted', 'TurnedDown', 'Refused', 'Given']),
      decision: decision.extend({ reason: z.string().nullable().describe('Why it was turned down or refused, as they were told') }).nullable().describe('How it went; null while it waits'),
      verified: z.boolean(),
      ...locked,
      nameTag: nameTag.describe('Once it is decided'),
      may: z.object({ correct: z.boolean(), lock: z.boolean(), unlock: z.boolean() }).describe('What whoever is signed in may do besides, as far as this goes: it is asked again as they do'),
    }),
  })
)

export const DetailReviewList = define(
  'DetailReviewList',
  'What waits for the signed-in person, the oldest first: whose detail and which, and not what it reads.',
  z.object({
    apiVersion,
    kind: z.literal('DetailReviewList'),
    metadata: ListMeta,
    items: z.array(z.object({ apiVersion, kind: z.literal('DetailReview'), metadata: ObjectMeta, spec: z.object(reviewOf) })),
  })
)

const seen = z.object({ resourceVersion: z.string() }).describe('As it was read, so that what is decided is what was looked at')
const reason = text(500, 'Use 500 characters or fewer.')

export const DetailDecisionCreate = define(
  'DetailDecisionCreate',
  'Answer a DetailReview.',
  z.object({
    apiVersion: apiVersion.optional(),
    kind: z.literal('DetailDecision').optional(),
    metadata: seen,
    spec: z.discriminatedUnion('outcome', [
      z.object({ outcome: z.literal('Right'), ...how, lock }).describe('It is right as it is, or the change they ask for is'),
      z.object({ outcome: z.literal('Wrong'), ...how, correction: detailValue, lock }).describe('It is wrong, and this is right: it is changed, and checked with that. Something else than what is there, and never of a preferred name'),
      z
        .object({ outcome: z.literal('Given'), username: z.string().min(1).describe('Letters of one script, and hyphens or spaces between words. No digits, and none that is taken') })
        .describe('Of a `Username`: they get this one, for as long as they go by the name they have. Where it shows more of their legal name than that does, only once they say so'),
      z.object({ outcome: z.literal('TurnedDown'), reason }).describe('It could not be checked, or the change is not made, and why, which they read. What is there stays'),
    ]),
  })
)

export const DetailLockCreate = define(
  'DetailLockCreate',
  'Lock a detail that is verified.',
  z.object({ apiVersion: apiVersion.optional(), kind: z.literal('DetailLock').optional(), metadata: seen })
)

export const DetailLock = define(
  'DetailLock',
  'A locked detail, for whoever may unlock it: whose and which, and not what it reads.',
  z.object({ apiVersion, kind: z.literal('DetailLock'), metadata: ObjectMeta, spec: z.object({ detail, person, onNameTag }) })
)

export const NameTagLockCreate = define(
  'NameTagLockCreate',
  'Lock the name that is on somebody’s name tag.',
  z.object({
    apiVersion: apiVersion.optional(),
    kind: z.literal('DetailLock').optional(),
    spec: z.object({
      detail: z.literal('PreferredName').describe('The name they go by: with no preferred name, that is their legal one, and it is locked with this'),
      username: z.string().min(1).describe('Whose it is'),
      person: z.string().min(1).describe('The name on the tag. If they go by another now, nothing is locked'),
    }),
  })
)

export const DetailLockList = define(
  'DetailLockList',
  'Which details are locked, for whoever may unlock them, the longest first.',
  z.object({ apiVersion, kind: z.literal('DetailLockList'), metadata: ListMeta, items: z.array(DetailLock) })
)

export const DetailLockDelete = define(
  'DetailLockDelete',
  'Unlock a detail, and say why to whose it is.',
  z.object({ apiVersion: apiVersion.optional(), kind: z.literal('DetailLock').optional(), metadata: seen, spec: z.object({ reason }) })
)

export const DetailRecordCreate = define(
  'DetailRecordCreate',
  'Open one person’s record by the whole of their email address.',
  request('DetailRecord', z.object({ email: z.string() }))
)

export const DetailRecord = define(
  'DetailRecord',
  'Those of one person’s details that the signed-in person may put right without being asked; or, once they did, the one they did.',
  z.object({
    apiVersion,
    kind: z.literal('DetailRecord'),
    metadata: z.object({}),
    spec: z.object({ email: z.string() }),
    status: z.object({
      person,
      nameTag,
      details: z.array(
        z.object({
          detail,
          value: detailValue,
          resourceVersion: z.string(),
          verified: z.boolean(),
          decision: decision.nullable().describe('What was last found of it'),
          ...locked,
          may: z.object({ lock: z.boolean(), unlock: z.boolean() }),
        })
      ),
    }),
  })
)

export const DetailCorrectionCreate = define(
  'DetailCorrectionCreate',
  'Put one detail of a record right, which is to have checked it. Send what is there to say that it is right.',
  z.object({
    apiVersion: apiVersion.optional(),
    kind: z.literal('DetailCorrection').optional(),
    metadata: seen,
    spec: z.object({ email: z.string(), detail, correction: detailValue, ...how, lock }),
  })
)

/** What name tags are made for, as the API names each. */
export const TAG_KINDS = ['Tray', 'Pictures', 'Fold', 'Sheets'] as const
const tagSize = z.enum(['Card', 'Neck']).describe('`Card`: 85.725 by 53.975 mm, a plastic card. `Neck`: 86 by 120 mm, to wear around the neck')
const tagged = {
  username: z.string().min(1).describe('Whose it is'),
  person: z.string().min(1).describe('The name on the tag'),
}
const colored = {
  color: z.enum(TAG_COLORS).describe('What color all of the tag has, front and back, by what the organization’s documents say of their roles. `White` where they say nothing'),
  role: z.string().nullable().describe('The position or committee that the color is for, in the words of those documents, which the tag has under the name. Null where it is for every member, or white'),
}
const madeFor = z
  .discriminatedUnion('kind', [
    z.object({ kind: z.literal('Tray'), tray: z.string().min(1).describe('A `NameTagTray`') }).describe('Plastic cards, in a tray that takes them into a printer'),
    z.object({ kind: z.literal('Pictures') }).describe('A picture of each side, for a program or a template of their own'),
    z.object({ kind: z.literal('Fold'), size: tagSize }).describe('Paper, with both sides beside each other, to cut out and fold'),
    z.object({ kind: z.literal('Sheets'), size: tagSize }).describe('Paper, printed on both sides'),
  ])
  .describe('What they are for')

export const NameTagSearchCreate = define(
  'NameTagSearchCreate',
  'Find whom a name tag can be made for.',
  request('NameTagSearch', z.object({ name: z.string().max(200).optional().describe('Part of the name they go by, or of their username. Without it, those who have no tag, or one that is not as it would be now'), from: z.int().min(0).optional().describe('Where to go on: `next`, as the answer before had it') }))
)

export const NameTagSearch = define(
  'NameTagSearch',
  'Whom a name tag can be made for: members in good standing with a username, as the service that keeps the membership has it.',
  z.object({
    apiVersion,
    kind: z.literal('NameTagSearch'),
    status: z.object({
      people: z.array(
        z.object({
          ...tagged,
          person: z.string().describe('The name they go by, which goes on the tag'),
          checked: z.boolean().describe('Whether somebody checked that name'),
          locked: z.boolean().describe('Whether it is locked, so that it stays as it is on the tag'),
          own: z.boolean().describe('It is whoever asks'),
          ...colored,
          last: z.object({ madeTimestamp: timestamp, outdated: z.boolean().describe('It has another name, address, color or role than one would have now') }).nullable().describe('The last tag made for them'),
        })
      ),
      next: z.int().nullable().describe('Where to go on, where there may be others after these; null where there is nobody else. There can be some with nobody found yet, as only so many are looked at for one answer'),
    }),
  })
)

const batchOf = {
  on: madeFor,
  memberSince: z.boolean().describe('Whether the tags say since when each is a member'),
}

export const NameTagBatchCreate = define(
  'NameTagBatchCreate',
  'Make name tags.',
  z.object({
    apiVersion: apiVersion.optional(),
    kind: z.literal('NameTagBatch').optional(),
    metadata: z.object({ name: z.uuid() }).describe('A random name of your own: sent twice under it, they are made once'),
    spec: z.object({
      ...batchOf,
      people: z.array(z.object(tagged)).min(1, 'Pick somebody.').max(MOST_AT_A_TIME, `Make ${MOST_AT_A_TIME} or fewer at a time.`),
    }),
  })
)

export const NameTagBatch = define(
  'NameTagBatch',
  'Name tags that were made at once: those that are still right, as they were made, and who the others are.',
  z.object({
    apiVersion,
    kind: z.literal('NameTagBatch'),
    metadata: ObjectMeta,
    spec: z.object(batchOf),
    status: z.object({
      by: person.describe('The name whoever made them goes by; null for somebody who has no account here any more'),
      tags: z.array(
        z.object({
          ...tagged,
          address: z.string().describe('Where the code on it leads: their page at the service that keeps the membership'),
          memberSince: timestamp.nullable().describe('Null where the tag doesn’t say'),
          checked: z.boolean().describe('Whether somebody checked that name'),
          locked: z.boolean(),
          own: z.boolean().describe('It is whoever asks'),
          chipTimestamp: timestamp.nullable().describe('When the address was written to the chip in it'),
          ...colored,
        })
      ),
      outdated: z
        .array(z.object({ ...tagged, reason: z.enum(['DetailChanged', 'ColorChanged']).describe('`DetailChanged`: they have another name or address now. `ColorChanged`: that is as it was, and the color or what it is for is another') }))
        .describe('Whose tag is not as one would be now: this is what a new one would be made of. What the tag says is not told'),
      impossible: z.array(z.object({ person })).describe('Who can’t have a tag now; why is not said. Null for somebody who doesn’t go by the name on it any more'),
      may: z.object({ lock: z.boolean().describe('Lock the names on them, each with a `DetailLock`: not their own') }),
    }),
  })
)

export const NameTagBatchList = define(
  'NameTagBatchList',
  'The last name tags that were made, the newest first.',
  z.object({
    apiVersion,
    kind: z.literal('NameTagBatchList'),
    metadata: ListMeta,
    items: z.array(
      z.object({
        apiVersion,
        kind: z.literal('NameTagBatch'),
        metadata: ObjectMeta,
        spec: z.object(batchOf),
        status: z.object({ by: person, own: z.boolean().describe('Whoever asks made them'), people: z.array(z.string()).describe('Whom they were made for, by the name that each goes by now') }),
      })
    ),
  })
)

export const NameTagChipCreate = define(
  'NameTagChipCreate',
  'Say that the address on a tag was written to the chip in it, or that it was not.',
  request('NameTagChip', z.object({ username: tagged.username, written: z.boolean() }))
)

const quarters = z
  .number()
  .min(-FURTHEST / QUARTERS, `Use ${-FURTHEST / QUARTERS} to ${FURTHEST / QUARTERS}.`)
  .max(FURTHEST / QUARTERS, `Use ${-FURTHEST / QUARTERS} to ${FURTHEST / QUARTERS}.`)
  .multipleOf(1 / QUARTERS, 'Use quarters of a millimeter, like 0.75.')
const tray = {
  move: z.object({ right: quarters, down: quarters }).describe('How far everything is moved on it, in millimeters: less than 0 is to the left, and up'),
  layout: z
    .object({
      paper: z.object({ width: z.number().min(PAPER.least).max(PAPER.most), height: z.number().min(PAPER.least).max(PAPER.most) }),
      lies: z.enum(['Flat', 'Upright']).describe('How the cards lie in it: the right way up, or on their side with the top edge to the left'),
      unit: z.enum(['Millimeters', 'Inches']).describe('What it was measured in, for it to be shown in that'),
      cards: z.array(z.object({ left: z.number().min(0).max(PAPER.most), top: z.number().min(0).max(PAPER.most) })).min(1).max(MOST_CARDS).describe('How far each is from the left and the top of the paper'),
    })
    .nullable()
    .describe('Of `own`, which the organization measured, in millimeters; null for every other, whose layout is known'),
}

export const NameTagTray = define(
  'NameTagTray',
  'A tray that takes plastic cards into a printer, as this organization has set it up: `canon-mp`, say, or `own`.',
  z.object({
    apiVersion,
    kind: z.literal('NameTagTray'),
    metadata: ObjectMeta,
    spec: z.object(tray),
    status: z.object({ checked: z.boolean().describe('Whether somebody here has saved how far everything is moved on it, also as it came: until then a card may be printed where it doesn’t lie') }),
  })
)

export const NameTagTrayList = define(
  'NameTagTrayList',
  'The trays there are, and `own` once the organization has measured one.',
  z.object({ apiVersion, kind: z.literal('NameTagTrayList'), metadata: ListMeta, items: z.array(NameTagTray) })
)

export const NameTagTrayPatch = define(
  'NameTagTrayPatch',
  'Set a tray up. What is left out stays as it is.',
  z.object({
    apiVersion: apiVersion.optional(),
    kind: z.literal('NameTagTray').optional(),
    metadata: z.object({ resourceVersion: z.string().nullable() }).describe('As it was read, or null for `own` before there is one, so that two people don’t undo each other'),
    spec: z.object({ move: tray.move.optional(), layout: tray.layout.optional() }),
  })
)

export const NameTagList = define(
  'NameTagList',
  'When name tags were made for the signed-in person, the last first. What is on one is for whoever makes them.',
  z.object({
    apiVersion,
    kind: z.literal('NameTagList'),
    metadata: ListMeta,
    items: z.array(z.object({ apiVersion, kind: z.literal('NameTag'), metadata: ObjectMeta })),
  })
)

export const PolicyDecision = define(
  'PolicyDecision',
  'A decision policy made about the signed-in person, as recorded for audits.',
  z.object({
    apiVersion,
    kind: z.literal('PolicyDecision'),
    metadata: ObjectMeta,
    spec: z.object({
      decision: z.string().describe('The rule asked: `authz`, `release`, or of somebody else’s detail, `verifying`, `correcting` or `locking`'),
      path: z.string(),
      input: z.unknown().optional(),
    }),
    status: z.object({
      result: z.unknown().optional(),
      error: z.string().nullable().describe('Why no decision could be made, which counts as no'),
      summary: z.string().describe('What was decided, in words'),
      engine: z.string().describe('`builtin`, `bundle` or `server`'),
      revision: z.string().describe('Which rules answered'),
      erased: z.array(z.string()).describe('What was left out of the record'),
    }),
  })
)

export const PolicyDecisionList = define(
  'PolicyDecisionList',
  'A list of policy decisions, newest first.',
  z.object({
    apiVersion,
    kind: z.literal('PolicyDecisionList'),
    metadata: ListMeta,
    items: z.array(PolicyDecision),
  })
)

const RelatedResource = z.object({
  ref: z.string().describe('A link, such as the article of the bylaws a rule enforces'),
  description: z.string().optional(),
})

export const Policy = define(
  'Policy',
  "The policy in force, for the people it governs: what each decision is for in the organization's words, the rules, and who signed them. Anyone may read it.",
  z.object({
    apiVersion,
    kind: z.literal('Policy'),
    metadata: ObjectMeta,
    spec: z.object({
      engine: z
        .enum(['builtin', 'bundle', 'server'])
        .describe("`builtin`: the service's own rules. `bundle`: the organization's, run here. `server`: an OPA server's"),
      revision: z
        .string()
        .optional()
        .describe("Which revision of the organization's policy: the distribution's version, and a digest of the rules and settings"),
      commit: z.string().optional().describe('The commit it was built from'),
      organization: z
        .record(z.string(), z.unknown())
        .describe('What the organization says about itself in the policy: its name, where the policy is kept'),
      layers: z
        .array(
          z.object({
            path: z.string(),
            role: z
              .enum(['base', 'parent', 'organization'])
              .describe(
                "`base`: a service's rules, as it ships them. `parent`: the policy of a distribution this one extends. `organization`: what the organization added"
              ),
            package: z.string().optional(),
            version: z.string().optional(),
          })
        )
        .describe('What the policy was built from, in order'),
      packages: z.array(
        z.object({
          name: z.string().describe('The Rego package: `fairgarden.id`'),
          title: z.string().optional(),
          description: z.string().optional(),
          related: z.array(RelatedResource),
          decisions: z.array(
            z.object({
              name: z.string(),
              path: z.string(),
              title: z.string().optional(),
              description: z.string().optional(),
              related: z.array(RelatedResource),
            })
          ),
          sources: z
            .array(z.object({ path: z.string(), layer: z.string().optional(), text: z.string() }))
            .describe('The Rego, as written'),
          about: z
            .literal(true)
            .optional()
            .describe('It is the organization’s policy on accounts, or on what is known of people, as its documents have it now'),
        })
      ),
      pages: z
        .array(
          z.object({
            id: z.string().describe('What to link to it by'),
            title: z.string().describe('As the document prints it, without its number, which means something only there'),
            cited: z
              .object({
                in: z.enum(['bylaws', 'procedures']),
                chapter: z.string().optional().describe('The chapter of the policies and procedures it is in'),
                number: z.string().optional().describe('As it is numbered there: `2.5`'),
                item: z.string().optional().describe('Which item of that, where it is only one'),
              })
              .optional()
              .describe('Where it is in the organization’s documents'),
            policy: z
              .object({ id: z.string(), of: z.string().optional().describe('The namespace of the organization that wrote it, where that is one this organization follows') })
              .optional()
              .describe('The policy it is there: `<documents>/policies/<id>`'),
            words: z.string().optional().describe('As they were adopted, in Markdown: these are binding, and the Rego is how a program reads them. Absent where a policy has no page that may be shown: what its decisions say of themselves is there instead'),
            packages: z.array(z.string()).describe('The packages read from it, by name'),
          })
        )
        .describe('The packages marked `about`, as the organization’s documents have them, in that order'),
      documents: z.string().optional().describe('Where the organization’s documents are kept, for its members to read'),
      privacy: z
        .object({
          keeper: z.string().describe('Who keeps it: the site'),
          signedInDays: z.number().describe('How long somebody stays signed in'),
          sharedDays: z.number().describe('How long a service has what somebody agreed to share, unless they stop'),
          decisionsDays: z.number().describe('How long each decision about somebody is kept'),
          services: z
            .array(z.object({ name: z.string(), displayName: z.string(), url: z.string().optional(), keepsDetails: z.boolean().describe('Whether it keeps details of its own that it can share with others'), delivers: z.boolean().describe('Whether it delivers what the others have for somebody, and is told how to reach them for that without asking') }))
            .describe('The services that sign people in here'),
        })
        .optional()
        .describe('What is kept about people here besides, on `current` alone'),
      withheld: z
        .number()
        .int()
        .min(1)
        .optional()
        .describe('How many files of what these go by are not for everybody, as they are in a private repository, or say so: they are in force as the rest is, and are left out of this'),
      settings: z.unknown().describe("The settings the rules read: the policy's data"),
    }),
    status: z.object({
      phase: z
        .enum(['Active', 'Refused', 'Unavailable', 'Undisclosed'])
        .describe(
          '`Active`: deciding, as described. `Refused`: a bundle from elsewhere is not signed by the organization, so nothing it would decide is allowed. `Unavailable`: the policy could not be read, with the same result. `Undisclosed`: an OPA server holds the rules'
        ),
      message: z.string().optional(),
      signature: z
        .object({ keyId: z.string(), algorithm: z.string() })
        .nullable()
        .describe('The key that signed it; null when nothing was signed'),
    }),
  })
)

export const ClaimsReview = define(
  'ClaimsReview',
  'Sent to a service that supplies claims, which answers with the same object and a `response`.',
  z.object({
    apiVersion,
    kind: z.literal('ClaimsReview'),
    request: z
      .object({
        uid: z.string().describe('Echo it back in the response'),
        purpose: z
          .enum(['Release', 'Preview'])
          .describe('Release: they go to `client`. Preview: shown to the person, who is deciding.'),
        subject: z.string().describe('The account, as `sub`'),
        client: z.object({ id: z.string(), name: z.string() }),
        scopes: z.array(z.string()),
        claims: z.array(z.string()).describe('The claims those scopes carry; others are dropped'),
      })
      .optional(),
    response: z
      .object({
        uid: z.string(),
        claims: z.record(z.string(), z.unknown()),
        reasons: z
          .record(z.string(), z.string())
          .optional()
          .describe('What was withheld, and why, in words the person is shown'),
      })
      .optional(),
  })
)

const keyUse = z
  .enum(['sig', 'cookie', 'client'])
  .describe('What a key is for: signing tokens, signing cookies, or the account’s own pages signing in')

export const KeyRotationCreate = define(
  'KeyRotationCreate',
  'Replace keys before their time.',
  z.object({
    apiVersion: apiVersion.optional(),
    kind: z.literal('KeyRotation').optional(),
    // Strict: what is asked for is done once, and a field misspelt would change what that is.
    spec: z.strictObject({
      uses: z.array(keyUse).min(1).optional().describe('Every kind, unless given'),
      retire: z
        .boolean()
        .default(false)
        .describe('Do away with them now, and with whatever they signed: for keys that may have leaked'),
      allTenants: z.boolean().default(false).describe('Every site this deployment serves, not this one alone'),
    }),
  })
)

export const KeyRotation = define(
  'KeyRotation',
  'Keys that were replaced.',
  z.object({
    apiVersion,
    kind: z.literal('KeyRotation'),
    metadata: z.object({ creationTimestamp: timestamp }),
    spec: z.object({ uses: z.array(keyUse), retire: z.boolean(), allTenants: z.boolean() }),
    status: z.object({
      replaced: z
        .array(z.object({ tenant: z.string(), use: keyUse, name: z.string().describe('Its `kid`') }))
        .describe('With `retire`, gone; otherwise, each in use until the one after it has been published for a day'),
    }),
  })
)

export const InvitationCreate = define(
  'InvitationCreate',
  'Invite somebody to have an account.',
  z.object({
    apiVersion: apiVersion.optional(),
    kind: z.literal('Invitation').optional(),
    spec: z.strictObject({
      email: z.string().max(320).describe('Whom to write to: also the `sub` of the token this is sent with'),
      url: z.url().max(2000).describe('Where the invitation leads, on the service that sends it'),
      locale: z.string().max(35).optional().describe('The language to write in, as a BCP 47 tag; the site’s own where it is not one of those there are'),
    }),
  })
)

export const Invitation = define(
  'Invitation',
  'An invitation that was sent. Nothing of it is kept here.',
  z.object({
    apiVersion,
    kind: z.literal('Invitation'),
    metadata: z.object({ creationTimestamp: timestamp }),
    spec: z.object({ email: z.string(), url: z.string(), locale: z.string().optional() }),
  })
)

export const UsernameCreate = define(
  'UsernameCreate',
  'Say that somebody started to join, which is when they get a username.',
  z.object({
    apiVersion: apiVersion.optional(),
    kind: z.literal('Username').optional(),
    spec: z.strictObject({
      subject: z.string().min(1).max(200).describe('Their account, as `sub`: also the `sub` of the token this is sent with'),
    }),
  })
)

export const Username = define(
  'Username',
  'That somebody started to join, as it was kept.',
  z.object({
    apiVersion,
    kind: z.literal('Username'),
    spec: z.object({ subject: z.string() }),
    status: z.object({
      username: z.string().optional().describe('Left out where they have none, or don’t share their `profile` with the service that asks; which of those is not said'),
    }),
  })
)

const contactMethod = z
  .enum(['Email', 'Mail', 'CertifiedMail', 'InPerson'])
  .describe('How it goes, which says what is told: their email address, once they have proven it; where they get their mail; or, `InPerson`, where they live')
const contactReview = {
  account: z.string().min(1).max(200).describe('Theirs, as `sub`: also the `sub` of the token this is sent with'),
  method: contactMethod,
}

export const ContactReviewCreate = define(
  'ContactReviewCreate',
  'Ask how to reach somebody, for one thing that is to be delivered to them.',
  z.object({
    apiVersion: apiVersion.optional(),
    kind: z.literal('ContactReview').optional(),
    spec: z.strictObject({
      ...contactReview,
      proof: z.string().min(1).max(4096).describe('That the service whose letter it is writes to them, as it signed that itself: whichever delivers it only passes this on'),
    }),
  })
)

export const ContactReview = define(
  'ContactReview',
  'How to reach somebody one way.',
  z.object({
    apiVersion,
    kind: z.literal('ContactReview'),
    spec: z.object(contactReview),
    status: z.object({
      name: z.string().nullable().describe('The name they go by; null for somebody who has given none'),
      email: z.string().optional().describe('For an `Email`. Left out where they have not proven that it is theirs'),
      address: z
        .object({
          street_address: z.string().optional(),
          locality: z.string().optional(),
          region: z.string().optional(),
          postal_code: z.string().optional(),
          country: z.string().optional(),
        })
        .optional()
        .describe('For anything on paper, as the OpenID Connect `address` claim has one. Left out where they gave none'),
    }),
  })
)

export const ContactUse = define(
  'ContactUse',
  'That a service had something sent to somebody. The service that delivers it was told where, and nobody else.',
  z.object({
    apiVersion,
    kind: z.literal('ContactUse'),
    metadata: ObjectMeta,
    spec: z.object({
      service: z.string().describe('The client ID of the service that had something for them'),
      detail: z.enum(['Email', 'MailingAddress', 'ResidentialAddress']).describe('Which of their addresses it went to'),
    }),
    status: z.object({
      displayName: z.string().describe('What the service is called'),
      logo: BrandLogo.nullable().describe('Its own; null for one that has none'),
      lastTimestamp: timestamp.describe('When that was last. Nothing is kept of the times before'),
    }),
  })
)

export const ContactUseList = define(
  'ContactUseList',
  'Which services had something sent to a person, the last first.',
  z.object({ apiVersion, kind: z.literal('ContactUseList'), metadata: ListMeta, items: z.array(ContactUse) })
)

/** A name in small letters with a hyphen between two words, as the documents have for a position. Capitals are taken for small letters: they never make it another one. */
const positionId = z
  .string()
  .toLowerCase()
  .max(MOST_LETTERS)
  .regex(/^[\p{L}\p{N}][\p{L}\p{M}\p{N}-]*$/u, 'A position goes by small letters and hyphens, like secretary.')
const oneLine = (most: number) => z.string().trim().min(1).max(most)
/** One that the database has as well, where the year before 1 is no year 0. */
const day = z.iso.date().refine((written) => !written.startsWith('0000'), 'There is no year 0.')
const accountId = z.string().min(1).max(255)

const position = z
  .strictObject({
    id: positionId.describe('Which position, by the name the organization’s documents have for it: `secretary`'),
    title: oneLine(200).describe('What it is called'),
  })
  .describe('A position in the organization')

/** How somebody came to a position. */
export const TAKES_OFFICE = ['Elected', 'Filled'] as const
/** How somebody left one. */
export const LEAVES_OFFICE = ['TermOver', 'Resigned', 'Removed'] as const

const meetingRef = z
  .strictObject({
    body: oneLine(120).describe('Whose meeting it was: `membership`, or `committee:tools`'),
    name: oneLine(200).describe('What it is called'),
    heldOn: day.describe('Which day it was held'),
    url: z.url().max(2000).describe('Where its minutes are, on the service that keeps the meetings'),
  })
  .describe('A meeting')

const from = day.describe('From which day they hold it')
const until = day.nullable().describe('When their term is over; null where that is not known. Nobody loses a position by that day alone')

/** As far as the database counts. */
const MOST_REVISIONS = 2_147_483_647
const electionResult = z.strictObject({
  uid: oneLine(200).describe('Which decision it is: also the `sub` of the token this is sent with'),
  revision: z.int().min(1).max(MOST_REVISIONS).describe('Counts up with each correction. One that is not higher than what is known changes nothing'),
  position,
  meeting: meetingRef,
  takesOffice: z
    .array(z.strictObject({ account: accountId, how: z.enum(TAKES_OFFICE).describe('`Filled` is a vacancy that was filled until the term is over'), from, until: until.optional() }))
    .max(200)
    .describe('Whoever holds it from here on: with none in a correction, nobody was elected after all'),
  leavesOffice: z.array(z.strictObject({ account: accountId, how: z.enum(LEAVES_OFFICE) })).max(200).describe('Whoever holds it no more. A term is over as the next one begins'),
})

const holding = z.object({ account: accountId, from: day.nullable().describe('From which day; null where nobody said'), until })

export const ElectionResultCreate = define(
  'ElectionResultCreate',
  'Say what a meeting decided of who holds a position, or correct what was said of it before.',
  z.object({ apiVersion: apiVersion.optional(), kind: z.literal('ElectionResult').optional(), spec: electionResult })
)

export const ElectionResult = define(
  'ElectionResult',
  'What a meeting decided of who holds a position, and who does now.',
  z.object({
    apiVersion,
    kind: z.literal('ElectionResult'),
    spec: electionResult,
    status: z.object({
      revision: z.int().describe('The one that is known now: a later one than was sent, where that is older'),
      holders: z.array(holding).describe('Whoever holds the position today, by this or by anything else. Somebody who takes office later is not among them yet'),
    }),
  })
)

export const PositionReviewCreate = define(
  'PositionReviewCreate',
  'Ask who holds which position.',
  z.object({
    apiVersion: apiVersion.optional(),
    kind: z.literal('PositionReview').optional(),
    spec: z.strictObject({ accounts: z.array(accountId).max(5000).optional().describe('Only what these people hold; everybody, where it is left out') }),
  })
)

export const PositionReview = define(
  'PositionReview',
  'Who holds which position today.',
  z.object({
    apiVersion,
    kind: z.literal('PositionReview'),
    spec: z.object({ accounts: z.array(accountId).optional() }),
    status: z.object({
      holders: z.array(
        holding.extend({
          position: z.object({ id: z.string(), title: z.string().describe('What the organization’s documents call it now') }),
          knownSince: timestamp.describe('When it was written down here'),
          meeting: z.object({ body: z.string(), name: z.string(), heldOn: day, url: z.string() }).nullable().describe('The meeting that decided it; null for what was written down by hand, or was so from the start'),
        })
      ),
    }),
  })
)

const founding = z
  .strictObject({
    account: accountId.optional(),
    email: z.string().max(320).optional().describe('For somebody without an account: whoever proves that this address is theirs has the position from then on'),
    position,
    from: from.nullable().optional(),
    until: until.optional(),
  })
  .refine(({ account, email }) => (account === undefined) !== (email === undefined), 'Say whom it is about by an account or by an email address, and not by both.')

export const FoundingPositionsCreate = define(
  'FoundingPositionsCreate',
  'Hand over who held which position before that was kept here.',
  z.object({ apiVersion: apiVersion.optional(), kind: z.literal('FoundingPositions').optional(), spec: z.strictObject({ positions: z.array(founding).max(2000) }) })
)

export const FoundingPositions = define(
  'FoundingPositions',
  'Who held which position before that was kept here, and what became of it.',
  z.object({
    apiVersion,
    kind: z.literal('FoundingPositions'),
    metadata: z.object({ creationTimestamp: timestamp }),
    status: z.object({
      positions: z
        .array(z.enum(['Given', 'Waiting', 'Kept']))
        .describe('Each in the order it was sent. `Waiting` is for an address nobody has proven yet, and `Kept` a position that was given here already, which stays as it is'),
    }),
  })
)

const heldIn = {
  person: z.string().nullable().describe('What they go by; null for somebody who has no account here any more, or gave no name'),
  own: z.boolean().describe('Whether that is the signed-in person'),
  from: day.nullable().describe('From which day; null where nobody said'),
  until,
  how: z.enum(['Elected', 'Filled', 'Given', 'Founding']).describe('By a meeting, by hand, or so from the start'),
  meeting: meetingRef.nullable().describe('The meeting that decided it'),
  givenBy: z.string().nullable().describe('Who wrote it down here, by what they go by'),
  givenTimestamp: timestamp,
}
const heldPosition = z.object({ name: z.string().describe('What it is known by here'), ...heldIn })

const pastPosition = heldPosition.extend({
  left: z
    .object({
      on: day,
      how: z.enum(LEAVES_OFFICE),
      meeting: meetingRef.nullable(),
      by: z.string().nullable().describe('Who wrote that down here'),
      timestamp,
    })
    .nullable()
    .describe('Null for one that goes on'),
  takenBackTimestamp: timestamp.nullable().describe('When a correction of its minutes said that this never was'),
})

export const Position = define(
  'Position',
  'A position in the organization, and who holds it.',
  z.object({
    apiVersion,
    kind: z.literal('Position'),
    metadata: ObjectMeta,
    spec: z.object({
      title: z.string(),
      elected: z.boolean().describe('Whether somebody is elected to it, by the organization’s documents, or by what it is called where they don’t have it'),
      inDocuments: z.boolean().describe('Whether the organization’s documents have it'),
      noLongerInDocuments: z.boolean().describe('Whether they had it before, and have it no more. What somebody still holds of it is ended by hand, also where it was a meeting’s'),
      body: z.object({ id: z.string(), name: z.string().nullable() }).nullable().describe('What whoever holds it sits on: `officers`, `board`, `executive` or a committee'),
      termYears: z.number().nullable(),
      seats: z.number().nullable().describe('How many hold it at once, where the documents say'),
    }),
    status: z.object({
      changedIn: z.enum(['Meetings', 'Here']).describe('Where it changes: an elected one at a meeting, once the organization uses the service that keeps those'),
      mayChange: z.boolean().describe('Whether the signed-in person may give it and end it here'),
      mayOnlyGive: z
        .boolean()
        .describe('Whether they may give it to somebody else, as well as whoever holds it, and do nothing besides. So it is for whoever could say who holds every position until the organization’s documents left that to others, until the first of those has begun'),
      mayChangeUntil: z
        .object({ on: day.describe('The day on which somebody else begins who may'), person: z.string().nullable().describe('What they go by') })
        .nullable()
        .describe('For whoever set the organization up, who may only until somebody holds a position that lets them. Null for anybody else, and where nobody is to begin yet'),
      holders: z
        .array(
          heldPosition.extend({
            leaves: z.boolean().describe('Whether it is settled that it is over for them on the day `until`'),
            mayEnd: z.boolean().describe('Whether the signed-in person may end this here. What was given by hand and has yet to begin they may also where the position changes in `Meetings`, and so they may whatever is `noLongerInDocuments`'),
            decidedSince: meetingRef.nullable().describe('For what was given by hand and has yet to begin: a meeting that elected somebody to the position as well, as was told after that, whenever it was held'),
          })
        )
        .describe('Whoever holds it, and whoever is to from a day that has yet to come'),
      waiting: z.array(z.object({ name: z.string(), email: z.string(), from: day.nullable(), until, mayEnd: z.boolean().describe('Whether the signed-in person may take this back') })).describe('For whoever proves that an address is theirs'),
      history: z.array(pastPosition).optional().describe('Whoever ever held it, the last first. Only of one that is read by itself'),
    }),
  })
)

export const PositionList = define('PositionList', 'The positions there are.', z.object({ apiVersion, kind: z.literal('PositionList'), metadata: ListMeta, items: z.array(Position) }))

export const HeldPosition = define(
  'HeldPosition',
  'A position the signed-in person holds.',
  z.object({
    apiVersion,
    kind: z.literal('HeldPosition'),
    metadata: ObjectMeta,
    spec: z.object({ title: z.string(), ...heldIn }),
    status: z.object({ changedIn: z.enum(['Meetings', 'Here']) }),
  })
)
export const HeldPositionList = define('HeldPositionList', 'The positions the signed-in person holds.', z.object({ apiVersion, kind: z.literal('HeldPositionList'), metadata: ListMeta, items: z.array(HeldPosition) }))

export const PositionSearchCreate = define(
  'PositionSearchCreate',
  'Look for a member to give a position to.',
  z.object({ apiVersion: apiVersion.optional(), kind: z.literal('PositionSearch').optional(), spec: z.strictObject({ name: z.string().max(200).describe('Some of the name they go by, or of their username') }) })
)
export const PositionSearch = define(
  'PositionSearch',
  'Members in good standing whose name that is.',
  z.object({
    apiVersion,
    kind: z.literal('PositionSearch'),
    status: z.object({
      people: z.array(z.object({ account: z.string(), person: z.string(), username: z.string().nullable() })),
      more: z.boolean().describe('Whether there are others by more of the name'),
    }),
  })
)

export const PositionHolderCreate = define(
  'PositionHolderCreate',
  'Give a member a position.',
  z.object({
    apiVersion: apiVersion.optional(),
    kind: z.literal('PositionHolder').optional(),
    spec: z.strictObject({
      position: z.strictObject({
        name: positionId,
        title: oneLine(MOST_LETTERS).optional().describe('For one that nobody has here yet: what it is called'),
        resourceVersion: z.string().max(100).describe('Of the position as it was read. Refused where it is another by now'),
      }),
      account: accountId,
      from: from.optional().describe('Today, unless given'),
      until: until.optional(),
      inPlaceOf: z.string().max(200).optional().describe('Whose term is over as this one begins: the `name` of one of its `holders`. All of them go on, unless given'),
    }),
  })
)
export const PositionEndingCreate = define(
  'PositionEndingCreate',
  'End what somebody holds, from today on.',
  z.object({ apiVersion: apiVersion.optional(), kind: z.literal('PositionEnding').optional(), spec: z.strictObject({ how: z.enum(LEAVES_OFFICE) }) })
)

export const PositionAssignmentCreate = define(
  'PositionAssignmentCreate',
  'Have somebody hold a position, where nobody can give it any more; or say that meetings are not kept in a service of the site.',
  z.object({
    apiVersion: apiVersion.optional(),
    kind: z.literal('PositionAssignment').optional(),
    // Strict: it is done once, and a field misspelt would change what that is.
    spec: z
      .strictObject({
        email: z.string().max(320).optional().describe('Whose it is to be: the address they sign in with, which they have proven'),
        position: position.optional().describe('Which. The organization’s documents have the last word on what it is called'),
        until: day.optional().describe('When their term is over, if that is known'),
        meetings: z.literal(false).optional().describe('The organization keeps its meetings in no service of the site any more: elected positions are written down here again, until the next result comes'),
      })
      .refine(({ email, position }) => (email === undefined) === (position === undefined), 'Say both who, by `email`, and which `position`.')
      .refine(({ email, meetings }) => email !== undefined || meetings !== undefined, 'There is nothing to do: send an `email` and a `position`, or `meetings: false`.'),
  })
)
export const PositionAssignment = define(
  'PositionAssignment',
  'What whoever runs the site had done about its positions.',
  z.object({
    apiVersion,
    kind: z.literal('PositionAssignment'),
    metadata: z.object({ creationTimestamp: timestamp }),
    status: z.object({ holders: z.array(holding.extend({ position })).describe('Everything the person holds now'), meetings: z.boolean().describe('Whether meetings say who is elected') }),
  })
)

export type Position = z.infer<typeof Position>
export type PositionList = z.infer<typeof PositionList>
export type HeldPosition = z.infer<typeof HeldPosition>
export type HeldPositionList = z.infer<typeof HeldPositionList>
export type PositionSearch = z.infer<typeof PositionSearch>
export type PositionAssignment = z.infer<typeof PositionAssignment>
export type ElectionResult = z.infer<typeof ElectionResult>
export type ElectionResultCreate = z.infer<typeof ElectionResultCreate>
export type PositionReview = z.infer<typeof PositionReview>
export type PositionReviewCreate = z.infer<typeof PositionReviewCreate>
export type FoundingPositions = z.infer<typeof FoundingPositions>
export type FoundingPositionsCreate = z.infer<typeof FoundingPositionsCreate>
export type ContactMethod = z.infer<typeof contactMethod>
export type ContactReview = z.infer<typeof ContactReview>
export type ContactReviewCreate = z.infer<typeof ContactReviewCreate>
export type ContactUse = z.infer<typeof ContactUse>
export type ContactUseList = z.infer<typeof ContactUseList>
export type Username = z.infer<typeof Username>
export type UsernameCreate = z.infer<typeof UsernameCreate>
export type Invitation = z.infer<typeof Invitation>
export type InvitationCreate = z.infer<typeof InvitationCreate>
export type Status = z.infer<typeof Status>
export type StatusReason = z.infer<typeof StatusReason>
export type Address = z.infer<typeof Address>
export type Brand = z.infer<typeof Brand>
export type BrandImage = z.infer<typeof BrandImage>
export type BrandLogo = z.infer<typeof BrandLogo>
export type AccountSpec = z.infer<typeof AccountSpec>
export type Account = z.infer<typeof Account>
export type Issuer = z.infer<typeof Issuer>
export type DetailRequest = z.infer<typeof DetailRequest>
export type DetailRequestList = z.infer<typeof DetailRequestList>
export type DetailEvent = z.infer<typeof DetailEvent>
export type DetailEventList = z.infer<typeof DetailEventList>
export type DetailAccess = z.infer<typeof DetailAccess>
export type DetailReview = z.infer<typeof DetailReview>
export type DetailReviewList = z.infer<typeof DetailReviewList>
export type DetailRecord = z.infer<typeof DetailRecord>
export type DetailRequestCreate = z.infer<typeof DetailRequestCreate>
export type DetailDecisionCreate = z.infer<typeof DetailDecisionCreate>
export type DetailValue = z.infer<typeof detailValue>
export type DetailMethod = z.infer<typeof how.method>
export type DetailDecided = z.infer<typeof decision>
export type DetailLock = z.infer<typeof DetailLock>
export type DetailLockList = z.infer<typeof DetailLockList>
export type Passkey = z.infer<typeof Passkey>
export type PasskeyList = z.infer<typeof PasskeyList>
export type PasskeyChallenge = z.infer<typeof PasskeyChallenge>
export type Grant = z.infer<typeof Grant>
export type GrantList = z.infer<typeof GrantList>
export type Session = z.infer<typeof Session>
export type ScopeRequest = z.infer<typeof ScopeRequest>
export type Interaction = z.infer<typeof Interaction>
export type InteractionPhase = z.infer<typeof InteractionPhase>
export type Identification = z.infer<typeof Identification>
export type EmailChallenge = z.infer<typeof EmailChallenge>
export type LoginCreate = z.infer<typeof LoginCreate>
export type MockMessage = z.infer<typeof MockMessage>
export type MockMessageList = z.infer<typeof MockMessageList>
export type ClaimsReview = z.infer<typeof ClaimsReview>
export type Policy = z.infer<typeof Policy>
export type NameTagSearch = z.infer<typeof NameTagSearch>
export type NameTagSearchCreate = z.infer<typeof NameTagSearchCreate>
export type NameTagBatch = z.infer<typeof NameTagBatch>
export type NameTagBatchCreate = z.infer<typeof NameTagBatchCreate>
export type NameTagBatchList = z.infer<typeof NameTagBatchList>
export type NameTagTray = z.infer<typeof NameTagTray>
export type NameTagTrayList = z.infer<typeof NameTagTrayList>
export type NameTagTrayPatch = z.infer<typeof NameTagTrayPatch>
export type NameTagList = z.infer<typeof NameTagList>
export type TagOn = z.infer<typeof madeFor>
export type PolicyDecision = z.infer<typeof PolicyDecision>
export type PolicyDecisionList = z.infer<typeof PolicyDecisionList>
export type KeyRotation = z.infer<typeof KeyRotation>
