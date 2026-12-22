# M5.5 Launch Readiness

## Goal

Complete the spec's SEO, supporting pages, privacy-safe analytics, accessible loading/error/empty states, responsive checks, and automated verification before deployment.

## Approach

1. Add metadata, canonical URLs, social sharing cards, icons/manifest, robots, and sitemap.
2. Add the not-found and error pages, privacy and terms pages, public contact details, deletion confirmation, and mobile upload CTA.
3. Review upload/results flows for loading, failure, empty, keyboard, reduced-motion, image alt text, and mobile viewport behavior.
4. Add cookieless event tracking without resume or skill values, gated on a configured analytics domain.
5. Add Playwright coverage for metadata, static endpoints/assets, and unknown routes; run browser checks at the spec's target viewports and Lighthouse if available.
6. Record the result, remaining external setup, and exact deployment steps.

## Risks and boundaries

- Privacy/terms content must describe actual data handling and avoid pretending to be jurisdiction-specific legal advice. Product copy must not name processing vendors or implementation APIs.
- A real public contact email and analytics domain may require user-provided deployment configuration; placeholders must not ship.
- Lighthouse scores depend on production hosting and cannot be claimed from a local build alone.
- The local machine does not have Playwright Chromium, and network policy blocked the browser download. Automated browser checks are configured for CI; a local visual pass can use the available app browser.
- The privacy page is a truthful product-data summary, not a final jurisdiction-specific notice. Confirm the operator identity, country, lawful basis, recipient categories, transfer details, and data-rights contact flow before launch. The [ICO privacy notice guidance](https://ico.org.uk/for-organisations/advice-for-small-organisations/privacy-notices-and-cookies/how-to-write-a-privacy-notice-and-what-goes-in-it/) and [GDPR Article 13](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/) identify these as disclosure details.
- Pakistan's official [MoITT legislation list](https://www.moitt.gov.pk/Legislations) currently labels the May 2023 Personal Data Protection Bill as a draft. Do not describe that proposal as enacted law; confirm applicable obligations for the actual operator and audience before launch.
- The initial milestone commit is pushed to `main`; any remaining M5.5 code or documentation changes need their own conventional commit.

## Done when

- Every M5.5 checkbox in `docs/JOBIFY_SPEC.md` is implemented or explicitly recorded as blocked on deployment configuration.
- New end-user copy stays vendor-neutral and explains data handling plainly.
- Responsive and accessibility behavior is checked at 375, 768, 1024, and 1440 px; Playwright checks pass.
- Lint, typecheck, unit tests, and production build pass.
- README and decision notes reflect actual launch state.

## Current status

Implemented: route metadata/canonicals, robots and sitemap, generated share image and icons, privacy/terms and error pages, contact handling, mobile CTA, loading/error/empty states, action-only analytics, and seven passing browser assertions including a mocked resume-to-match flow.

Still blocked or unverified:

- Vercel production aliases are `jobify-haris-builds18.vercel.app` and `jobify-ruby-eight.vercel.app`; production `NEXT_PUBLIC_SITE_URL` points at the former and the contact inbox is configured. Branch-specific preview variables now include the canonical production URL and contact inbox. The current preview was already building when these values were added, so a later deployment must confirm the build picks them up. No analytics domain is configured, so action counts remain disabled until one is provided.
- The owner identified the public operator as Harris.A, based in Pakistan; this identity is now stated on the privacy and terms pages. The remaining jurisdiction-specific disclosures still need review; do not invent them.
- All seven e2e assertions passed using installed Chrome, including metadata, custom 404, static assets, viewport checks at 375/768/1024/1440, and mocked resume-to-match. The stock Playwright Chromium executable is absent. On Windows, the runner did not exit during server cleanup after reporting the passing cases, so it was interrupted; CI should confirm clean runner completion.
- Lint, typecheck, unit tests (8), and production build pass. The local build warns about its localhost site URL; the production Vercel environment has the public HTTPS origin. Analytics remains disabled until configured.
- The preview serves the home, privacy, terms, robots, sitemap, manifest, and share image with the expected status codes and canonical URLs. Vercel SSO protects preview deployments, so Lighthouse and public social-share debugger checks remain unverified.
- Production-targeted environment variable names are present in Vercel. Secret values were not retrieved or checked; preview does not yet have database, extraction, encryption, or cron secrets.
