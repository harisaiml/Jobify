Plans for large features go here before building.

## Active milestones

- M2, the jobs pipeline: listings are stored and refreshed; scheduled skill enrichment is processing the backlog.
- M3, matching: the scoring function and ranking route are implemented. [matching.md](matching.md) describes the scoring rules.
- M4, results experience: implemented in [src/components/JobResults.tsx](../../src/components/JobResults.tsx); [results-ui.md](results-ui.md) records the flow and design choice.
- M4 follow-up, resume improvement tips: three concise tips now appear in the skill review after a successful upload or sample profile; see [resume-improvement-tips.md](resume-improvement-tips.md).
- M2/M3 follow-up, expanded workplace coverage: search all work modes by default, retain remote-only filtering, and label known workplace types; see [workplace-types.md](workplace-types.md).
- M5, security and privacy hardening: implemented and verified; shared request limits, encrypted resume expiry cleanup, and sanitized service errors; see [hardening.md](hardening.md).
- M5.5, launch readiness: implementation and local browser assertions are complete; analytics configuration, jurisdiction-specific privacy review, Lighthouse, and public share-preview checks remain; see [launch-readiness.md](launch-readiness.md).
- M6, deployment: PR #2 is merged and the main production deployment is Ready. Required production environment variable names are present, but their values and scheduled refresh execution remain unverified. Hobby Cron Jobs run at most once daily, while the product spec requests a six-hour cadence; see [deploy.md](deploy.md).
- Phase 6, acceptance testing: the synthetic Mila Playwright case covers three ranked remote roles, each role's skill gaps, and the skills-to-learn panel. CI must verify it because local Chromium is unavailable; see [acceptance-testing.md](acceptance-testing.md).
