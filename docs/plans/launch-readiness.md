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
- The local Git metadata is currently read-only, so milestone commits may remain blocked by workspace permissions.

## Done when

- Every M5.5 checkbox in `docs/JOBIFY_SPEC.md` is implemented or explicitly recorded as blocked on deployment configuration.
- New end-user copy stays vendor-neutral and explains data handling plainly.
- Responsive and accessibility behavior is checked at 375, 768, 1024, and 1440 px; Playwright checks pass.
- Lint, typecheck, unit tests, and production build pass.
- README and decision notes reflect actual launch state.

## Current status

Implemented: route metadata/canonicals, robots and sitemap, generated share image and icons, privacy/terms and error pages, contact handling, mobile CTA, loading/error/empty states, action-only analytics, and Playwright checks including a mocked resume-to-match flow.

Still blocked or unverified:

- The public contact inbox has been set in ignored `.env.local`. `NEXT_PUBLIC_SITE_URL` is still local and no analytics domain is configured; set those in the deployment environment before launch.
- The operator identity and country are still needed to finish the jurisdiction-specific privacy disclosures.
- Playwright checks for page metadata, canonical links, the 404 response, robots, sitemap, manifest, icons, and share image passed without launching a browser. Full viewport and mocked-flow checks could not start because local Chromium is missing. Downloading it was blocked by DNS policy (`cdn.playwright.dev` was unavailable); CI installs it automatically.
- Lighthouse scores and the share debugger require a reachable browser and a public staging URL.
