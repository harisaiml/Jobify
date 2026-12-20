---
name: add-job-source
description: Add a new remote-job data source (API or feed) to Jobify's ingestion pipeline. Use when asked to support a new job board or when expanding job coverage.
---

# Add a job source

Goal: a new source that plugs into ingestion with no changes to matching or UI.

1. **Check the source's terms first.** Note rate limits, caching rules, and attribution requirements in `docs/DECISIONS.md`. If scraping is the only option or terms forbid reuse, stop and ask the user.
2. Create `src/lib/jobs/sources/<name>.ts` implementing the `JobSource` interface (`name`, `fetchJobs`, `normalize`). Validate the raw API response with a Zod schema; reject malformed items individually rather than failing the whole batch.
3. In `normalize`, set `is_remote` conservatively: only true when the source says so explicitly or the location clearly says remote/worldwide. Strip HTML from descriptions. Keep `source` + `source_id` stable for dedupe.
4. Register the source in the sources index so the cron ingest picks it up.
5. Save a recorded sample response in `tests/fixtures/jobs/<name>.json` and add tests: normalization, remote detection, malformed items skipped.
6. Add attribution text/link to the footer if the terms require it.
7. Run `pnpm ingest` once locally, confirm rows land with `is_remote = true`, no duplicates on a second run, then run lint, typecheck, and tests.
8. Never raise fetch frequency beyond what the terms allow.
