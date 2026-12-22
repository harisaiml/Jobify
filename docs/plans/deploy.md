# M6 Deployment

## Goal

Deploy the verified Jobify app with its database connection, daily protected refresh, and basic monitoring. Start with a preview deployment; move to production only after the preview checks pass and the owner approves the production release.

## Current starting point

- The source is pushed to `harisaiml/Jobify`; latest changes are on `codex/m6-preview-ready` and are not yet merged to `main`.
- Vercel project `jobify` is linked to that repository under the Hobby team.
- Production is on `main` at commit `6322f02`. The latest feature preview is ready at `jobify-ni86o4a4g-haris-builds18.vercel.app` from commit `9f48ced` (`target: null`); it has no deployment alias and is SSO-protected. Branch-specific preview values for the public canonical origin and contact inbox were added after this build started, so the next build must confirm they are loaded.
- Local lint, typecheck, unit tests, and production build pass. All seven browser assertions passed against installed Chrome; the Windows test runner hung during server cleanup.
- M5.5 still needs the public operator name and remaining legal disclosures. The production domain is not chosen. Lighthouse and public social-share checks remain unverified because the preview is protected by Vercel Authentication.
- Vercel production secrets were not inspected. Preview has its public canonical origin and contact inbox, but no database, extraction, encryption, or cron secrets. Resume extraction, persistence, and scheduled refresh therefore still need safe preview-environment validation.
- The dedicated database and required migration files already exist. Verify the production connection and migration state before running a migration; do not replay existing schema changes.
- `vercel.json` currently schedules one daily request through legacy Cron Jobs. Vercel now recommends Schedules for new work; static Schedules can call the existing route with `requestMethod: "GET"` and support 15-minute cadence on Hobby. Confirm current availability and test the six-hour ingestion cadence in preview before changing the schedule. See [Vercel's Cron-to-Schedules migration notes](https://vercel.com/changelog/vercel-cron-jobs-will-migrate-to-schedules).

## Approach

1. Close the remaining M5.5 content and configuration items, and confirm the exact public origin.
2. Use the existing Vercel project linked to `harisaiml/Jobify`; the first approved preview is ready and protected.
3. Set required runtime secrets directly in project environment settings. Never copy secret values into repository files, logs, or chat. Set the production site URL and optional analytics domain for the intended environment.
4. Verify the database connection and migration ledger, then apply only migrations that are not already present.
5. Verify that the scheduled route requires its secret and that the scheduled refresh performs both job ingestion and expired-resume cleanup. Test the planned six-hour ingestion cadence against the linked account's scheduler and plan.
6. Run CI and the preview browser checks, inspect privacy pages, and check mobile Lighthouse plus the social preview against the public preview URL.
7. After preview acceptance and explicit production approval, configure the production domain and environment, deploy production, and verify the schedule, uptime, and sanitized errors.

## Risks

- Missing or incorrect secrets can break extraction, database access, or scheduled cleanup. Set them in environment settings and validate without revealing values.
- Migrations can affect encrypted resume data. Compare the live migration ledger with checked-in migrations before applying anything.
- Legal copy must identify the real operator and describe actual processing and rights handling. Keep deployment gated until those details are verified.
- Production needs a public HTTPS origin for canonical links, SEO, and social previews.
- The checked-in legacy scheduler runs daily, while the product spec calls for ingestion every six hours. Do not claim a six-hour cadence until a supported schedule has been deployed and verified.
- Resume extraction and persistence are unavailable on the preview until the owner configures the required private environment values for the preview environment.

## Done criteria

- M5.5 blockers are resolved or deliberately documented by the owner.
- Preview uses the intended repository commit and environment, and all CI and browser checks pass.
- Database schema and migrations are verified without replaying applied changes.
- Protected cron succeeds and expired resume cleanup is verified.
- Production configuration uses the verified domain and operator details.
- Production deployment, scheduled refresh, uptime, and sanitized error monitoring are verified.
- README and `docs/DECISIONS.md` are current, and the milestone is committed.
