# M3 Skill Matching

## Goal

Rank active jobs by overlap between a candidate's reviewed skills and each job's extracted requirements. Return matched and missing skills with the listing and apply links.

## Scoring

- Required overlap = matched required skills / total required skills.
- Preferred overlap = matched preferred skills / max(total preferred skills, 1).
- Score = rounded `100 × (0.8 × required overlap + 0.2 × preferred overlap)`.
- List matched skills first from required, then preferred. List missing skills in that same order.
- Exclude jobs with no extracted skills; include all work modes by default and sort by score, then posting date.
- Aggregate the most common missing skills across the top 20 ranked jobs.

## Current implementation

- The ranking function is pure and canonicalizes names through the shared skill normalizer.
- The matching route accepts either an unexpired saved resume or a supplied skill list, supports a minimum score and page cursor, and is rate limited per client.
- The route only reads active listings with completed skill extraction.

## Dependency

Only listings with extracted skills can appear in match results. The latest refresh enriched 15 of 262 stored listings; remaining listings are processed in later batches.
