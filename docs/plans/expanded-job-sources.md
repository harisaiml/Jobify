# Expanded job sources

## Goal

Add more roles across industries and work modes to Jobify's existing matching flow.

## Approach

- Add Jobicy's public remote feed and YubHub's public category feeds.
- Validate each record, preserve stable IDs and link to the original application destination.
- Include clear source credit on results and in the footer. Keep the existing sources available.
- Limit each import to a manageable batch. Mark old entries from partial feeds inactive after a grace period.
- Add fixture based tests and an additive database enum migration.

## Risks

Jobicy's public links lead to its listing pages. YubHub's public data requires attribution and its license excludes the employer's original advert. Feed availability and category coverage can change. Skill extraction processes the import backlog in batches and can incur usage costs.

## Done criteria

- Both feeds normalize valid listings and skip malformed entries.
- Results show the correct source and application link, with accurate work mode labels.
- Existing sources continue to work and partial imports do not immediately deactivate unseen jobs.
- Lint, typecheck, tests and build pass, with the additive migration prepared for deployment.
