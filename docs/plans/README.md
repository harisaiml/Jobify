Plans for large features go here before building.

- Job bookmarks and application tracking are available on the current device. See [job-tracker.md](job-tracker.md).

## v1.1 roadmap

- [Saved searches](saved-searches.md): opt-in searches on the current device. Email alerts, more sources and the unknown skill review queue remain planned.

## Active milestones

- [Workspace settings](workspace-settings.md): browser-local appearance, session resume management and access to the application tracker.

- [Expanded job sources](expanded-job-sources.md): Jobicy and YubHub add coverage across industries.

- M2, the jobs pipeline: listings are stored and refreshed; scheduled skill enrichment is processing the backlog.
- M3, matching: the scoring function and ranking route are implemented. `matching.md` describes the scoring rules.
- M4, results experience: implemented in `src/components/JobResults.tsx`; `results-ui.md` records the flow and design choice.
- M4 follow-up, resume improvement tips: three concise tips now appear in the skill review after a successful upload or sample profile; see `resume-improvement-tips.md`.
- M2/M3 follow-up, expanded workplace coverage: search all work modes by default, retain remote-only filtering, and label known workplace types; see `workplace-types.md`.
- M5, security and privacy hardening: implemented and verified; shared request limits, encrypted resume expiry cleanup, and sanitized service errors; see `hardening.md`.
- M5.5, launch readiness: implementation and local browser assertions are complete; analytics configuration, jurisdiction-specific privacy review, Lighthouse, and public share-preview checks remain; see `launch-readiness.md`.
- M6, deployment: the latest feature is a ready Vercel preview from `codex/m6-preview-ready`; production still serves the older `main` build. Preview runtime secrets, cron verification, production approval, and monitoring checks remain; see `deploy.md`.
