# M4 Job Results Experience

## Goal

Let a person search jobs across work modes using their reviewed skills, compare matched and missing skills, and see the most common skills they could learn next.

## Approach

- Keep results in the current page session so resume details and skill lists do not enter the URL.
- Add a clear search action to the saved skill review step.
- Call the existing match route with reviewed skill names, all work modes by default, optional remote-only filter, minimum score, and page cursor.
- Add filter controls, ranked job cards, matched/missing skill chips, apply/source links, and a top-missing-skills panel.
- Keep loading, empty, and error states in plain language. Preserve keyboard access, focus visibility, reduced motion, and the existing Jobify design tokens.

## Design sketch

Desktop: reviewed skill rail and filters at left; ranked results in the main column; a pink learning panel beside the first page of results. Mobile: controls, learning panel, then one-column job cards.

```text
┌───────────────────────┬───────────────────────────────────┐
│ Reviewed skills       │ Your next move                    │
│ Remote only / score   │ Top missing skills                │
│ [Find matching jobs]  ├───────────────────────────────────┤
│                       │ 92%  Job title / company           │
│                       │ Matched chips / missing chips      │
│                       ├───────────────────────────────────┤
│                       │ More ranked listings               │
└───────────────────────┴───────────────────────────────────┘
```

## Risks and boundaries

- Matching returns only jobs with extracted skills; early results will grow as scheduled enrichment fills the queue.
- Results stay in memory and clear when the page reloads. The user can search again from the saved skill list.
- Job listing source attribution remains visible where the feed terms require it.

## Done when

- A user can search with reviewed skills, adjust remote/minimum-score filters, load another page, and inspect work mode, matched/missing skills, and apply links.
- Empty, loading, request-failure, and no-skill states give a useful next step.
- The UI works at mobile widths and follows the existing design constraints.
