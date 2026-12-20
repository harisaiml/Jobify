# M5 Security and Privacy Hardening

## Goal

Keep resume data protected through its full lifetime, apply request limits across server instances, and remove expired resume data automatically without placing personal data in logs.

## Approach

- Replace process-local limits with an atomic Postgres window counter in an unexposed schema. Store only HMACs of client addresses, scoped by endpoint; fail closed if the shared limit store is unavailable.
- Keep existing upload size and file-signature checks, encryption-at-rest, contact redaction, deletion, and generic failure messages. Remove infrastructure-specific setup details from user-facing route errors.
- Add daily cleanup for expired resume rows and old limit buckets to the existing protected scheduled refresh.
- Keep refresh logs limited to aggregate counts and sanitized error categories.
- Add focused tests for fixed-window boundaries, HMAC keying, and cleanup cutoffs.

## Risks and boundaries

- Requests need database access to apply limits; temporary database failure will return a generic unavailable response rather than allow unlimited traffic.
- Expiry cleanup runs on the existing daily scheduled refresh; local development only cleans when the protected refresh route is invoked.
- No resume content, direct contact data, raw client address, or secret may be logged or stored in the rate-limit table.

## Done when

- Limits are shared across application instances and separate for uploads, skill edits/deletes, and matches.
- Expired resumes and stale limiter rows are deleted by the scheduled refresh.
- Existing upload validation, encryption, PII removal, and delete behavior remain intact.
- `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` pass.

## Status

Implemented and verified in the dedicated database. The existing daily protected refresh deletes expired resumes and limiter buckets; the shared limiter table is in the unexposed `private` schema with RLS enabled and no API-role grants. After the user approved it, RLS was also enabled on `drizzle.__drizzle_migrations`; privileged server-side migration access remains available.
