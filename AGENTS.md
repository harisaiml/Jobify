# AGENTS.md — Jobify

Guardrails and working rules for any coding agent in this repo. Keep this file short in your head: the _what_ and the hard limits live here, the _how_ is yours.

## Where things live

- `docs/JOBIFY_SPEC.md` — product + engineering spec (the PRD and tech design). Read fully before coding.
- `docs/DECISIONS.md` — your running log: every ambiguity resolved and every deviation from a **[DEFAULT]** (date, what, why).
- `docs/agent-skills/` — repeatable workflows. Use them instead of improvising:
  - `add-job-source` — adding a remote-job API adapter
  - `add-ui-component` — adding a component in the Jobify design system
  - `frontend-design` — design craft: type, layout, copy, motion restraint, self-critique
- Plans for any new large feature go in `docs/plans/<feature>.md` _before_ building (goal, approach, risks, done criteria).

## Goal

Upload resume → extract skills → find remote jobs requiring those skills → show matched and **missing** skills per job. Hit the outcomes and acceptance test in the spec. Choose the path yourself unless a section is tagged **[CONSTRAINT]**.

## Order of work

1. **M0 first, always:** scaffold + guardrails (CI, Husky hooks, lint/typecheck/test, env validation). No feature code until CI is green.
2. Then M1 → M2 → M3 → M4 → M5 → M5.5 → M6. Finish and verify one milestone before starting the next.
3. Long tasks: work in small commits, keep the app runnable between commits, update `docs/DECISIONS.md` as you go.

## Hard constraints (never change without asking the user)

- **Stack:** Next.js App Router · TypeScript strict · Tailwind · Supabase Postgres · Drizzle · Zod · OpenAI structured outputs · Vitest · Playwright · Vercel · pnpm.
- **Scope:** no auth, payments, auto-apply, thank-you page, or non-remote jobs in the MVP.
- **Privacy/security:** resume text is PII. Encrypt at rest, auto-expire, hard-delete on request. Strip emails/phones/addresses _before_ any LLM call. Never log resume text, personal data, or keys. Validate uploads by magic bytes, 5 MB cap. Secrets via env only. `/api/cron/*` protected by `CRON_SECRET`. Rate-limit upload and match endpoints. Check each job API's terms and attribution before using it.
- **Design:** neo-brutalist per spec section 4.1. Fonts are **Archivo Black** + **Space Mono** only. Colors and spacing via tokens, never hardcoded hex. 3px black borders, hard offset shadows, zero radius, flat colors.
- **Quality floor:** WCAG AA contrast, keyboard focus visible, `prefers-reduced-motion` respected, responsive from 375px.
- **Launch readiness (M5.5)** items in the spec must all pass before deploy.

## Soft defaults (change if you have a better way; log it)

Folder layout, data model, matching weights, API shapes, exact component breakdown, page layout details, task order inside a milestone.

## Design work: how to use the frontend-design skill

The reference design (neo-brutalist) is the brief, and the skill itself says the brief's words win. So where the skill warns against all-caps labels, mono labels, `→` on buttons, zero radius, or hard shadows: **those are required here.** Use the skill for everything else: plan the page before coding, one memorable moment per screen, restrained motion (no fade-up on every section, no hover animation on every card), a clear type scale with line length under 80 characters, plain-language UI copy (active voice, specific CTAs, errors that say what happened and how to fix it, empty states that invite action), CSS specificity hygiene, and a self-critique pass before finishing.

## Commands (keep working at all times)

```
pnpm dev | lint | typecheck | test | test:e2e | test:eval
pnpm db:generate | db:migrate | ingest | seed
```

Done means: `pnpm lint && pnpm typecheck && pnpm test` pass.

## Enforced guardrails (don't bypass)

- Husky `pre-commit`: lint-staged + typecheck. `pre-push`: unit tests.
- CI (`.github/workflows/ci.yml`) runs lint, typecheck, tests, build on every PR and push to `main`.
- Never use `--no-verify`, never disable a lint rule to get green; fix the cause or log why in `docs/DECISIONS.md`.

## Code standards

- No `any`; no `@ts-ignore` without a reason comment. Zod at every boundary (requests, LLM output, job sources, env).
- Logic in `src/lib/**` as small pure functions; route handlers and components stay thin.
- Cache LLM extraction by `content_hash`; never re-call for unchanged content.
- Tests ship with the code. Mock OpenAI and job APIs; use fixtures in `tests/fixtures/`.
- Conventional commits (`feat:`, `fix:`, `chore:`, `test:`, `docs:`, `refactor:`). No force-push, no history rewrites.

## Definition of done (per milestone)

1. The milestone's goal in the spec is met and verified (browser for UI, API + seed data otherwise).
2. Lint, typecheck, tests pass; CI green.
3. README and `docs/DECISIONS.md` updated.
4. Committed.

## Final acceptance test

Sample "Mila Novak" resume (Python, SQL, PyTorch, RAG) → ≥ 3 remote jobs with correct matched/missing chips, ML Engineer ranked first, "skills to learn next" populated.

## When finished

Report: what was built, what was skipped and why, open items in `docs/DECISIONS.md`, and exact steps to run locally and deploy.

## Next.js CLI notes

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
