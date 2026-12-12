# Changelog

## 0.1.0-alpha.0

- **Breaking:** A service's rotated secret is pointed at by `FG_ID_SERVICE_<NAME>_ROTATION`, not `_SECRET_CURRENT`, which Vercel flagged as a readable secret; needs `@fairgarden/distribution` 0.1.0-alpha.8 ([#9](https://github.com/fairgarden/id/pull/9))
- Update dependencies, among them Next 16.5, ESLint 10 and PGlite 0.6. PGlite 0.6 runs PostgreSQL 19, which cannot open the PostgreSQL 18 database an earlier version left in `.data/id`: delete that directory and the next start creates and migrates a new one ([#4](https://github.com/fairgarden/id/pull/4))
- Don't install a second workspace before `pnpm run` inside a distribution ([#5](https://github.com/fairgarden/id/pull/5))
- Sends sign-in emails through Resend's API when its Vercel integration has set `RESEND_API_KEY` and `FG_ID_SMTP_URL` is not set, from `no-reply@` its `RESEND_EMAIL_DOMAIN` ([#6](https://github.com/fairgarden/id/pull/6))
- Commit a deduped `pnpm-lock.yaml`, so CI and releases install exactly what was resolved ([#7](https://github.com/fairgarden/id/pull/7))
- The docs site builds from this workspace: `proxy.ts` imports its indicators relatively, which resolves without the app's path alias ([#7](https://github.com/fairgarden/id/pull/7))
- Serves many tenants, each a site on a domain of its own, through `@fairgarden/indicators`' tenant segment: pages, API and OIDC move under `[tenant]`, every row and key is the tenant's, each tenant gets its own provider and issuer, and `pnpm tenants` and `pnpm clients` add tenants and their services; `FG_TENANT` serves one tenant, configured by the environment as before. **Breaking:** migration `0003_tenants` deletes every account, passkey, session, key and logged decision, and the release before cannot run against the new schema, so rolling a deployment back past it is not supported ([#8](https://github.com/fairgarden/id/pull/8))
- A query failing on a table or column the database does not have logs, once, that the database has not been migrated to this release and how to migrate it, previews included ([#8](https://github.com/fairgarden/id/pull/8))
- The pages' words are in `.ftl` files, through `@fairgarden/localization`: English only, ready for another language. Needs `@fairgarden/design` 0.1.0-alpha.4, whose components hold no words of their own. What the API answers with, and the emails, are still English alone ([#10](https://github.com/fairgarden/id/pull/10))
- On the consent screen, the link to the policy is after the sentence about it, and who is signed in is on a line of its own ([#10](https://github.com/fairgarden/id/pull/10))
- The service calls itself FairGarden, one word, on its pages, in its emails and in passkey prompts, unless `FG_ID_NAME` names it otherwise ([#10](https://github.com/fairgarden/id/pull/10))
