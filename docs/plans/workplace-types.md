# Job search across work modes

## Goal

Show matching remote, hybrid, and on-site roles together by default. Keep a remote-only filter, and label a listing only as specifically hybrid or on-site when its source gives enough evidence.

## Approach

- Extend normalized source records and the jobs table with a `workplace_type` value: `remote`, `hybrid`, `onsite`, or `unknown`.
- Preserve the existing `is_remote` field for compatibility and fast remote-only filtering; migrate existing remote rows to `remote`, and other rows to `unknown`.
- Ingest all valid listings from current sources. Remotive records are remote. Arbeitnow's explicit `remote` flag identifies remote; explicit hybrid tags/location identify hybrid; other non-remote records remain unknown.
- Default API and UI searches to all work modes. Keep the current remote-only checkbox as an optional filter.
- Return and show work-mode labels on each job card.
- Test source classification and ensure non-remote listings are retained.

## Risks

- Sources may not distinguish hybrid from on-site. The UI must show “Work mode not specified” rather than guessing.
- Existing database rows need a backward-compatible migration before the new code can query the new column.
- Expanding the feed increases the backlog for cached job-skill extraction, which remains bounded per scheduled run.

## Done criteria

- All valid modes from current feeds are ingested and searchable by default.
- Remote-only filtering still works.
- Each listing shows an evidence-based work-mode label.
- Lint, typecheck, unit tests, and production build pass.
- Product spec and decisions log describe the expanded scope.
