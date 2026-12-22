# M2 Job Sources

## Goal

Build fetch and normalization adapters for the public Remotive and Arbeitnow feeds. Keep source IDs and application URLs stable so later ingestion can deduplicate and results can link users to the original posting.

## Approach

1. Validate each feed response with Zod and skip malformed entries individually.
2. Normalize source records into a shared job shape; mark remote only when explicit, and identify hybrid/on-site only from source details.
3. Strip HTML from descriptions before storing or extracting skills.
4. Keep job-source attribution and each original listing URL in normalized records.
5. Persist listings with a source-and-source-ID uniqueness key, refresh them daily, and extract skills only when a listing is new or its content changes.
6. Keep each refresh bounded: ingest at most 15 pages from a source and extract at most 15 pending listings per scheduled run.

## Risks

- Public API terms can change or permission can be revoked; review terms before launch and refresh conservatively.
- Remotive listings are delayed 24 hours, and both sources require links back to their source.
- Arbeitnow coverage skews toward Europe. Remote status must come from its explicit `remote` flag.
- Neither feed guarantees that job descriptions have a consistent HTML structure.

## Done criteria

- Both adapters validate feed envelopes and individual items.
- Normalized jobs preserve source, stable source ID, source listing URL, apply URL, description, and evidence-based workplace type.
- Fetch cadence is daily; the Remotive feed delays jobs by 24 hours and requires links and source attribution.
- Ingestion writes to the selected database, marks stale listings inactive, and is repeatable without duplicates.
- The scheduled route is protected by a local secret; add the same secret to deployment settings before enabling its schedule.
