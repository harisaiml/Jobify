Plans for large features go here before building.

## Active milestones

- M2, the jobs pipeline: listings are stored and refreshed; scheduled skill enrichment is processing the backlog.
- M3, matching: the scoring function and ranking route are implemented. `matching.md` describes the scoring rules.
- M4, results experience: implemented in `src/components/JobResults.tsx`; `results-ui.md` records the flow and design choice.
- M5, security and privacy hardening: implemented and verified; shared request limits, encrypted resume expiry cleanup, and sanitized service errors; see `hardening.md`.
- M5.5, launch readiness: in progress; public metadata, policy pages, and responsive/a11y checks are implemented, but final operator details and public deployment configuration remain open; see `launch-readiness.md`.
- M6, deployment: planned, not started; needs M5.5 closure and approval for a Vercel project/preview deployment; see `deploy.md`.
