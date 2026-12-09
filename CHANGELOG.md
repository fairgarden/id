# Changelog

## 0.1.0-alpha.0

- Update dependencies, among them Next 16.5, ESLint 10 and PGlite 0.6. PGlite 0.6 runs PostgreSQL 19, which cannot open the PostgreSQL 18 database an earlier version left in `.data/id`: delete that directory and the next start creates and migrates a new one ([#4](https://github.com/fairgarden/id/pull/4))
- Don't install a second workspace before `pnpm run` inside a distribution ([#5](https://github.com/fairgarden/id/pull/5))
- Sends sign-in emails through Resend's API when its Vercel integration has set `RESEND_API_KEY` and `FG_ID_SMTP_URL` is not set, from `no-reply@` its `RESEND_EMAIL_DOMAIN` ([#6](https://github.com/fairgarden/id/pull/6))
- Commit a deduped `pnpm-lock.yaml`, so CI and releases install exactly what was resolved ([#7](https://github.com/fairgarden/id/pull/7))
- The docs site builds from this workspace: `proxy.ts` imports its indicators relatively, which resolves without the app's path alias ([#7](https://github.com/fairgarden/id/pull/7))
