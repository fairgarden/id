# FairGarden Identification System

<!-- fg:version -->

Version **0.1.0-alpha.10**

<!-- /fg:version -->

An OpenID Connect provider for FairGarden services, built on
[oidc-provider](https://github.com/panva/node-oidc-provider). People pick
their language, then sign in with a passkey, or with a code or link sent to
their email, and decide service by service what each one can see. A new person
needs only to type an email address, and proves it later.

It keeps only what is sensitive, has to be verified or every service has to
agree on: email address, name, language, gender, pronouns, phone number, mailing and
residential addresses. Everything else about a person belongs to the services; the members service is where a profile is
filled in, and it can hand its own claims to other services through this one
(see [Claims from other services](#claims-from-other-services)).

## Running it

```bash
pnpm dev            # http://localhost:3010
```

Run `apps/members` alongside (port 3020), or `pnpm dev` at the repository root
for everything, to sign in to a service.

Nothing else is needed locally. Without a database URL, an embedded Postgres
([PGlite](https://pglite.dev)) starts in `.data/id` and is migrated for you.
Without SMTP, email goes to the mock mailbox at
[/dev/mailbox](http://localhost:3010/dev/mailbox), and the sign-in link is
logged. `.env.development` enrols the members service; override anything in
`.env.development.local`.

## Documentation

The docs are a site in this repository, covering every piece in more depth
than this page:

```bash
pnpm --filter @fairgarden/id-docs dev   # http://localhost:3034
```

## Testing

```bash
pnpm test                               # unit tests (vitest)
pnpm exec playwright install chromium   # once
pnpm test:e2e                           # browser tests (Playwright)
pnpm policy:test                        # the example policies (needs the opa CLI)
```

Nothing outside this repository is needed. The browser tests build the
service for production and sign in to it from `e2e/mock-service.ts`, which is
both an ordinary OIDC client and a service supplying the `training` scope's
claims; passkeys use Chromium's virtual authenticator. `.github/workflows/test.yml`
runs all three.

## Words

Everything the pages say is in `.ftl` files, one per language, in the
`_locales/` folder beside the pages that say it, and used as components,
`<Locale.SignIn />`, through
[`@fairgarden/localization`](https://github.com/fairgarden/localization).
The emails' are in `app/api/_locales/`.

They are in English and New York City's designated citywide languages under
Local Law 30: Arabic, Bengali, Chinese (Simplified and Traditional), French,
Haitian Creole, Korean, Polish, Russian, Spanish and Urdu; and in Italian and
German. They are listed in
`lib/languages.ts`. What the API answers with and the reasons the policy gives
are in English alone; in another language a page says what went wrong itself,
less exactly. To add a language, add its `.ftl` beside each `en.ftl` and a line
to `lib/languages.ts`.

A message a language would agree with the reader takes `$gender`: `male`,
`female` or `other`.

```bash
pnpm locales         # writes each _locales/index.ts and .ftl.d.ts, as next dev does
pnpm locales:check   # fails on a missing message, or one kept too far from where it is used
```

## Tenants

One deployment serves many sites, each a tenant named by its hostname, through
the tenant segment of `@fairgarden/indicators`: every page is under
`app/[tenant]/`, the REST API under `app/api/[tenant]/` and OIDC under
`pages/api/[tenant]/oidc/`. On a tenant's own domain the issuer is
`https://<tenant>` plus any mount point (`https://acme.org/id`); a preview
serves it under its hostname instead (`https://<preview>/id/acme.org`). Every
row is the tenant's, and each tenant has its own keys, sessions, accounts and
services, and its own provider.

A deployment serving many tenants serves only those added to it, and enrols
each one's services in the database:

```bash
pnpm tenants add acme.org --name "Acme"
pnpm tenants logo acme.org logo.svg
pnpm clients add events --tenant acme.org --url https://events.acme.org --claims tickets
```

Set `FG_TENANT=acme.org` when building to serve one tenant on every host
instead, with no tenant in any path, configured by the environment as below.

## Configuration

Every variable is described in [.env.example](.env.example). The ones that
matter most, for a deployment serving one tenant:

| Variable | |
| --- | --- |
| `FG_ID_URL` | The public URL. The OIDC issuer, passkey domain and email links follow from it, so this is what white-labelling changes. |
| `FG_ID_NAME` | The name people see on every page, email and passkey prompt, instead of the one in `brand/brand.json`, at the root of the repository it is deployed from. The logos are there too: `brand/logo.svg`, and `brand/<service>/logo.svg`. |
| `FG_ID_SECRET` | Encrypts the keys kept in the database: a long random value. Rotate it with `pnpm dist env rotate`. |
| `FG_ID_DATABASE_URL` | Any Postgres. Neon's Vercel integration sets `DATABASE_URL`, which is used when this is not. |
| `FG_ID_SMTP_URL` | Where sign-in emails are sent from. Resend's Vercel integration sets `RESEND_API_KEY`, which is used when this is not. |
| `FG_ID_SERVICE_<NAME>_*` | A service that signs in here. |

Inside a monolith the issuer is `FG_ID_URL` plus the mount point, such as
`https://example.com/id`. Serving many tenants, it is each tenant's domain
plus the mount point, and `FG_ID_URL` is not used.

## Services

Serving many tenants, each tenant's services are enrolled with `pnpm clients
add`; a monolith enrols the apps it mounts beside this one for every tenant by
itself. Serving one, each service can instead be a group of variables; the name
becomes its client ID.

```bash
FG_ID_SERVICE_EVENTS_URL=https://events.example.com
```

Its redirect URI defaults to `<URL>/auth/callback` and its post-logout URI to
`<URL>`; `_REDIRECT_URIS`, `_LOGOUT_URIS` and `_NAME` change them.

Every service signs in to the [FAPI 2.0 Security Profile][fapi], as do the
account's own pages: its request is pushed ahead of the browser (PAR), it proves
who it is with a key of its own (`private_key_jwt`), and its tokens work only
with a key it holds (DPoP). No secret is shared: a service publishes the other
half of its keys at `<URL>/auth/jwks`, or `_JWKS_URI`, a set for each tenant.
There are no public clients.

[fapi]: https://openid.net/specs/fapi-security-profile-2_0-final.html

## What people agree to share

The first time a service asks for something, the person sees each scope with
what it would share, and chooses. `openid` is always shared; `email` and
`profile` start ticked; `legal_name`, `phone`, `address`, `residential_address` and anything
from another service start unticked, so sharing them is always a choice, but for
what a service is enrolled as being no use without (`_REQUIRES`). What
they refuse is remembered, and the page at `/account/sharing` lists every
service with what it can see and a way to remove its access, which revokes its
tokens at once.

| Scope | Claims |
| --- | --- |
| `openid` | `sub`, `amr` |
| `email` | `email`, `email_verified`; the address is `null` until it is verified |
| `email_shown` | `email_shown`: the verified address, for the service to show the other people who use it |
| `profile` | `name`, `nickname`, `preferred_username`, `locale`, `gender`, `pronouns`, `updated_at` |
| `legal_name` | `legal_name`, `legal_name_verified` |
| `phone` | `phone_number`, `phone_number_verified` |
| `phone_shown` | `phone_number_shown`: the number, for the service to show the other people who use it |
| `address` | `address` (mailing), `address_verified` |
| `residential_address` | `residential_address`, `residential_address_verified` |
| `offline_access` | a refresh token |

`name` is the name they prefer (`nickname`), or their legal one where they gave no
other. With a preferred name, the legal one leaves this service by `legal_name` alone.
`preferred_username` is their username, for the address of their page and a name tag. They
get one once the service that keeps the membership says that they started to join, and
their address is verified. It is made of the name they prefer and follows it, is never
anybody else's, and shows a legal name only once they say that it may.

`email_shown` and `phone_shown` are asked about only by themselves: `prompt=consent`
with `openid` and one or both, when somebody sets out to show them. Any other
request can list them, and is told what still holds.

## Claims from other services

A service can own scopes whose claims it keeps itself:

```bash
FG_ID_SERVICE_MEMBERS_CLAIMS=membership        # scope:claim,claim — here, both "membership"
```

When a person shares `membership` with another service, this one POSTs a
`ClaimsReview` to members at `<URL>/api/v1alpha1/claimsreviews` (or
`_CLAIMS_ENDPOINT`) and passes on what it answers, much as Kubernetes sends an
admission review. Nothing is copied here. The request carries a JWT signed
with the current token key, typed `fg-claims-review+jwt` and addressed to the
service, which checks it against this service's JWKS. The contract is in the
OpenAPI document's `webhooks`; `apps/members` implements it.

## What services are told

When something a service was given changes, is taken back or is over, it is told soon after:
a signed event (RFC 8417, with CAEP's `token-claims-change` and `session-revoked`) is sent to
`<URL>/api/v1alpha1/securityevents`, with only what that service may know. It is written to
`id_signals` in the transaction of the change, sent once the person has their answer, and
tried again for three days. `@fairgarden/policy/signals` has what a service checks one with. See
[What services are told](docs/app/(lib)/overview/signals/page.mdx).

## REST API

The pages call a Kubernetes-style API, one route file per resource under
`app/api/[tenant]/`, at these public paths on each site:

- `/api` and `/api/v1alpha1` list the versions and resources
- `/api/v1alpha1/<resource>[/<name>[/<subresource>]]` serves them
- `/api/openapi/v3` is the OpenAPI 3.1 document

Objects have `apiVersion: id.fairgarden.org/v1alpha1`, `kind`, `metadata`,
`spec` and `status`; lists are `<Kind>List`; every error is a `Status`;
updates are JSON merge patches, refused with 409 when `metadata.resourceVersion`
is stale. `v1alpha1` means it can still change. The routes and their Zod
schemas are in `lib/server/api-*.ts` and `lib/api/schemas.ts`, and the OpenAPI
document is generated from them.

The OIDC endpoints themselves are oidc-provider's, at `/oidc/*`, with
discovery at `/.well-known/openid-configuration`.

## Database

Drizzle, over `pg`. The schema is `lib/server/schema.ts`; migrations are in
`drizzle/`.

```bash
pnpm db:generate --name add-thing   # write the next migration from the schema
pnpm db:migrate                     # apply what is pending
pnpm db:rollback [--steps N | --to TAG]
pnpm db:status
pnpm db:studio
```

drizzle-kit writes each migration forward; its rollback is the hand-written
`<tag>.down.sql` beside it, which `db:generate` leaves as a stub. Migrations
run in order, one transaction each, under a lock, and one edited after it ran
is refused. A real database is migrated by the build that deploys it —
`pnpm migrate`, which is [`fg-dist migrate`][migrate] and runs after
`next build` — or by hand with `db:migrate`, and never at start-up, so a
deployment never changes its schema by surprise. Every migration has to work
with the release before it too: a Vercel rollback runs no build.

[migrate]: https://github.com/fairgarden/distribution/blob/main/docs/app/commands/migrate/page.mdx

## Keys

Token signing keys (ES256) and cookie secrets live in the database, each
tenant's its own, and rotate by themselves every 30 days
(`FG_ID_KEY_ROTATION_DAYS`). They are encrypted there with a key made from
`FG_ID_SECRET`, which can be rotated without changing any of them. A new key is published
a day before it signs anything, and kept for two rotations after, so services
that cache the JWKS never see a token they cannot verify. Running instances
pick up a change within a minute. To replace
keys in production before then, as after a leak, ask the service itself at
`POST /api/v1alpha1/keyrotations`, with a token that `pnpm dist env
operator-token` makes and that works once. With the database at hand:

```bash
pnpm keys list
pnpm keys rotate [--all-tenants]    # replace them before their time
pnpm keys rotate --retire           # do away with them now, after a leak
```

To keep keys in a secret store instead, set `FG_ID_JWKS` (`pnpm keys
generate` prints one; `pnpm keys rotate --env` prints the next) and
`FG_ID_COOKIE_SECRETS`.

## Policy

Authorization goes through one place, `lib/server/policy.ts`, built on
[@fairgarden/policy](https://github.com/fairgarden/policy): `authz` (may this person do this
to this resource — a Kubernetes SubjectAccessReview's attributes) and
`release` (which scopes may this service be offered, and why not the others).

Who may see and change an account is id's own rule, which no policy changes.
What another service is given is the organization's to say, in its documents:
`release` asks the policy that answers
`accounts.fairgarden.org/policies/sharing` about each thing a service asks for,
and `accounts.fairgarden.org/policies/retention` says how long things are
kept. Where the documents say nothing of it, it is up to each person. Three more,
`verifying`, `correcting` and `locking`, say who may check somebody's name or address,
put it right and lock it: an officer, once the person asked, and nobody, where they say
nothing. Whoever may lock a preferred name can also lock the name on somebody's name tag,
checked or not. `name-tag` says what color somebody's name tag has by what they do, and every
tag is white where they say nothing.

The documents are the distribution's `policies/`, kept with
[procedure](https://github.com/fairgarden/procedure). id's build takes a copy
(`fg-dist policy use --minify`) to run in process, and procedure tells it what
is adopted after that. `examples/privacy` is what such policies look like:

```bash
pnpm policy:test   # fg-policy test --base examples/services --dir examples/privacy
```

`/policy` is the privacy policy: what is kept, who gets it and how long for,
then the organization's own policies on it, in the words that were adopted. The
rules behind them are folded away, and there to download and check with an
`opa` of one's own. What is in a private repository is left out.

Every decision on what is allowed is recorded in `id_policy_decisions`, in OPA's decision log
format, labelled with the revision of the policy that made it, and kept 400
days (`FG_ID_POLICY_LOG_RETENTION_DAYS`), or less where the documents say so; every revision is kept in
`id_policy_revisions`, so a decision can be read beside its rules.
`pnpm policy:log` exports them as JSON lines for an audit, and
`FG_ID_POLICY_LOG_STDOUT=true` also writes each to standard output for a log
drain.

Policy is meant to be seen. Every reason `release` gives for withholding a
scope is shown on the consent screen, and so is every reason another service's
own policy gives for what it keeps back (`ClaimsReview.response.reasons`).
People can read the decisions made about them at `/account/decisions`, or at
`/api/v1alpha1/policydecisions`. Each service asks its own questions of the
same policy: members' are in `apps/members/policies`.

## Deploying on Vercel

1. Connect Neon, which sets `DATABASE_URL`. The build migrates it, with the
   commands in `vercel.json`, from this repository or as `apps/id` in a
   distribution.
2. Set `FG_ID_URL` to the domain, `FG_ID_NAME`, `FG_ID_SMTP_URL` (or connect
   Resend) and `FG_ID_EMAIL_FROM`, and a group of `FG_ID_SERVICE_*` per service.
3. Keys need nothing: they are created on first use.

A monolith mounting this app must list `oidc-provider` in its own
`serverExternalPackages`: oidc-provider relies on its class names, which a
bundle would minify.

## URLs

`/account` is where people manage their details, passkeys and services, and opening it
signed out goes straight to signing in; `/login` says why, where that did not work. `/positions` is
where whoever may writes down who holds which position. `/interaction/<uid>` is where signing in to
any service happens, and `/sign-out`, `/signed-out` and `/error` are pages
oidc-provider sends people to. `/` is a short introduction.

`/en/…` redirects to the same path without the prefix. A `theme` cookie of
`light` or `dark` selects a variant of every page rendered with that theme on
`<html>`, and every variant is prerendered. `locale` and `gender` cookies, kept
for the whole site, hold the language this browser shows and the form a message
agrees with; see [Signing in](docs/app/(lib)/overview/signing-in/page.mdx). The
locale, preferences and flags are declared in `lib/indicators.ts` and put into the path by
`@fairgarden/indicators`; link with the `Link` from `lib/link.ts` rather than
`next/link`.

<!-- fg:releasing -->

## Releasing

This module releases on its own. `0.1.0-alpha.10` is what main is working towards,
not what is published — the version here is always the next one. Its release
notes are the top section of `CHANGELOG.md`, where every pull request adds a
line linking itself.

1. **Publish it.** Run the *Publish* workflow from the Actions tab, picking the
   dist tag. It refuses if that version is already on npm. Once it is out, open
   pull requests are held — their changelog check fails — so nothing is noted
   under a version that has already shipped.
2. **Start the next version.** `pnpm next-version` opens a pull request moving
   main to `0.1.0-alpha.11` and starting its section of the
   changelog, or `pnpm next-version --id rc` to change identifier. Merging it
   lifts the hold. A prerelease gets no maintenance branch; there is no
   released line behind it yet.

A held pull request goes on once it is brought up to date with main and its
line is moved into the new version's section.

Every push to main publishes `@fairgarden/id@canary`. A canary is not a release and
carries no promise; it is there so main can be tried without a checkout.

<!-- /fg:releasing -->
