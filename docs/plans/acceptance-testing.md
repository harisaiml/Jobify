# Phase 6 Acceptance Testing

## Goal

Verify the central Jobify journey with the synthetic Mila Novak profile: resume review, job matching, correct per-role skill gaps, and an aggregate learning panel. Keep the checks deterministic and independent of live services or stored personal resumes.

## Approach

1. Mock the resume and match endpoints in Playwright using the Mila skills and three remote job listings.
2. Derive scores from the matching rules: ML Engineer first, followed by Data Analyst and Backend Engineer.
3. Assert the matched and missing skills for each role, plus the populated skills-to-learn panel.
4. Run the browser acceptance test and full local checks; use CI when the local browser binary is unavailable.
5. Never upload a real resume to production for this test.

## Risks

- Mocked browser coverage verifies the user journey and API shape, but does not prove that production currently has enough eligible jobs.
- Live resume extraction contains personal data and may incur usage charges, so this acceptance case uses only synthetic data.

## Current verification

- pnpm lint, pnpm typecheck, and pnpm test pass locally (8 unit tests).
- Local Playwright browser cases are blocked because the Chromium executable is missing. Installing it failed because cdn.playwright.dev could not be resolved; CI must verify this acceptance test.
- Production deploy is Ready. Scheduled refresh execution and the current production job inventory remain unverified.
