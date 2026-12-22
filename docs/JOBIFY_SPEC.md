# JOBIFY — Build Spec for Coding Agent

> You are a senior software engineer + AI engineer. Build **Jobify** end-to-end by following the SDLC phases below in order. Do not skip phases. Commit after each milestone. If something is ambiguous, pick the simplest option, note it in `docs/DECISIONS.md`, and keep moving.

> **How to read this spec.** Each section is tagged:
>
> - **[CONSTRAINT]** — non-negotiable. Follow exactly. (Stack, privacy/security, design tokens and fonts, acceptance test, requirements.)
> - **[DEFAULT]** — my suggested approach. You own the _how_: if you know a better way that still meets the goal, use it and log the change in `docs/DECISIONS.md` (what, why).
>
> Goal over steps: hit the stated outcome and the definition of done. Don't treat task lists as scripts.

---

## Phase 1 — Discovery & Requirements

### 1.1 Product summary

Jobify is a **Smart Job Search Engine**. User uploads a resume → Jobify extracts their skills → finds remote, hybrid, and on-site jobs requiring those skills → shows, per job, which skills they match and which they are **missing**.

### 1.2 Core user story (the 3 bullets from the reference)

1. It reads your resume and picks out your skills.
2. It searches for remote, hybrid, and on-site jobs that ask for those same skills.
3. It shows you which skills you are missing for each job.

### 1.3 Functional requirements (MVP) [CONSTRAINT]

| ID   | Requirement                                                                                   |
| ---- | --------------------------------------------------------------------------------------------- |
| FR1  | Upload resume (PDF, DOCX; max 5 MB) or paste text                                             |
| FR2  | Extract name, headline/title, and skills from the resume                                      |
| FR3  | Let user edit/add/remove extracted skills before searching                                    |
| FR4  | Fetch + store jobs across available work modes from external sources, refreshed on a schedule |
| FR5  | Extract required skills from each job description                                             |
| FR6  | Rank jobs by match score against the user's skills                                            |
| FR7  | For each job show: matched skills, missing skills, match %, apply link                        |
| FR8  | Optional "Remote only" toggle (default OFF; show all work modes)                              |
| FR9  | Filters: min match %, skill, company                                                          |
| FR10 | Aggregated "Top missing skills" across all results (what to learn next)                       |

### 1.3b Non-functional requirements [CONSTRAINT]

- Results page loads < 2s (after matching is cached)
- Resume text is PII: encrypted at rest, deletable by user in one click, never logged
- Works on mobile (responsive)
- WCAG AA contrast, keyboard navigable
- No auth required for first-run demo; optional login to save resumes
- SEO + social ready: unique meta title/description per page, Open Graph/Twitter cards, favicon set, `robots.txt`, `sitemap.xml`
- Legal ready: Privacy Policy and Terms pages live and linked in the footer; real contact email shown on site
- Privacy-friendly analytics only (cookieless, no PII)

### 1.4 Out of scope (MVP)

Thank-you page (upload goes straight to results), cookie banner (cookieless analytics only), auto-apply, cover letter generation, employer-side features, payments, mobile native apps.

### 1.5 Success metrics [CONSTRAINT]

- Skill extraction recall ≥ 85% on a 20-resume test set
- Work mode labels match source evidence; unspecified work modes are not guessed
- Time from upload to first results < 15s

---

## Phase 2 — Planning

### 2.1 Milestones

| #    | Milestone        | Definition of done                                                   |
| ---- | ---------------- | -------------------------------------------------------------------- |
| M0   | Scaffold         | Repo, CI, lint, env handling, DB connected, "hello" page deployed    |
| M1   | Resume pipeline  | Upload → parse → extract skills → editable skill chips               |
| M2   | Jobs pipeline    | Ingest from ≥2 sources, normalize, dedupe, store, extract job skills |
| M3   | Matching         | Score + matched/missing per job via API                              |
| M4   | UI               | Full results experience matching design spec (Phase 4)               |
| M5   | Hardening        | Tests, rate limits, privacy/delete, error states, a11y               |
| M5.5 | Launch readiness | Every item in the Launch Readiness checklist (Phase 5) passes        |
| M6   | Deploy           | Production deploy + cron + monitoring                                |

### 2.2 Risks

| Risk                               | Mitigation                                                                                        |
| ---------------------------------- | ------------------------------------------------------------------------------------------------- |
| Job API terms/rate limits          | Adapter pattern, cache in DB, respect ToS + attribution, schedule ingestion instead of live calls |
| LLM skill extraction inconsistency | Structured output (JSON schema) + alias normalization + test set                                  |
| Messy resume PDFs                  | Fallback to paste-text; show extracted text for verification                                      |
| Cost of LLM calls                  | Extract job skills once at ingest, cache by content hash                                          |

---

## Phase 3 — Architecture & System Design

### 3.1 Stack (decided, don't re-litigate) [CONSTRAINT]

- **Frontend + API:** Next.js (App Router) + TypeScript + Tailwind CSS
- **DB / storage / auth:** Supabase (Postgres, Storage, optional Auth)
- **ORM:** Drizzle
- **LLM:** OpenAI API with structured outputs (small model for extraction, e.g. `gpt-4o-mini` class; make model name an env var)
- **Resume parsing:** `pdf-parse` (PDF), `mammoth` (DOCX)
- **Validation:** Zod
- **Scheduler:** Vercel Cron (or Supabase cron) hitting `/api/cron/ingest`
- **Tests:** Vitest (unit), Playwright (e2e)
- **Hosting:** Vercel

### 3.2 High-level flow

```
Upload resume ─► parse text ─► LLM extract (name, title, skills)
                                      │
                                      ▼
                         normalize skills (taxonomy + aliases)
                                      │
                                      ▼
 Cron ► Job source adapters ► normalize ► dedupe ► LLM extract job skills ► jobs + job_skills
                                      │
                                      ▼
                  Matching engine: score(user_skills, job_skills)
                                      │
                                      ▼
                    Ranked jobs + matched[] + missing[]
```

### 3.3 Folder structure [DEFAULT]

```
jobify/
  src/
    app/
      page.tsx                 # landing + upload
      results/page.tsx         # match results
      api/
        resume/route.ts        # POST upload/parse/extract
        resume/[id]/route.ts   # GET/PATCH/DELETE
        match/route.ts         # POST {resumeId|skills[]} -> ranked jobs
        jobs/route.ts          # GET jobs (filters)
        cron/ingest/route.ts   # protected by CRON_SECRET
    lib/
      db/ (schema.ts, client.ts)
      resume/ (parse.ts, extract.ts)
      skills/ (taxonomy.ts, normalize.ts, aliases.json)
      jobs/
        sources/ (types.ts, remotive.ts, arbeitnow.ts)
        ingest.ts
        extract-skills.ts
      match/ (score.ts)
    components/ (SkillChip, JobCard, ResumeCard, RemoteToggle, ...)
  tests/
  docs/DECISIONS.md
  README.md
```

### 3.4 Data model [DEFAULT]

```
resumes      id, created_at, expires_at, name, headline, raw_text_enc, file_hash
skills       id, slug (unique), label, category, aliases text[]
resume_skills resume_id, skill_id, source ('extracted'|'user_added')
jobs         id, source, source_id, title, company, company_logo_url, location_text,
             is_remote bool, workplace_type ('remote'|'hybrid'|'onsite'|'unknown'), salary_text, description, apply_url, posted_at,
             content_hash, fetched_at, active bool
             UNIQUE(source, source_id)
job_skills   job_id, skill_id, importance ('required'|'nice_to_have')
```

Indexes: `jobs(is_remote, active, posted_at desc)`, `job_skills(skill_id)`, `job_skills(job_id)`.

### 3.5 Job source adapter contract [CONSTRAINT: adapter pattern; DEFAULT: exact fields]

```ts
interface JobSource {
  name: string;
  fetchJobs(): Promise<RawJob[]>; // raw from API
  normalize(raw: RawJob): NormalizedJob; // to our schema
}
```

MVP adapters: **Remotive**, **Arbeitnow**. Include non-remote listings; classify hybrid/on-site only from explicit source details and otherwise use unknown. Verify each API's current terms, rate limits, and attribution requirements before shipping; add attribution links in the UI footer where required. Adding a new source must require only a new file in `sources/`.

### 3.6 Skill extraction (LLM) [DEFAULT]

- Input: resume text (truncate to ~12k chars). Output via JSON schema:

```json
{
  "name": "string",
  "headline": "string",
  "skills": [{ "name": "string", "evidence": "string" }]
}
```

- Rules in the prompt: only skills actually evidenced in the text; no inventing; include tools, languages, frameworks, platforms, and key methodologies; no soft-skill fluff.
- Job extraction: same approach, output `required[]` and `nice_to_have[]`.
- **Normalization:** map every extracted string through `aliases.json` (e.g., "JS"→"JavaScript", "Postgres"→"PostgreSQL", "pytorch"→"PyTorch"). Unknown skills get created with `category = 'unknown'` for later review.
- Cache job extraction by `content_hash`; never re-call LLM for unchanged jobs.

### 3.7 Matching algorithm [DEFAULT: weights and formula; CONSTRAINT: pure + tested, outputs matched/missing]

```
required_overlap  = |user ∩ required| / |required|
nice_overlap      = |user ∩ nice_to_have| / max(|nice_to_have|, 1)
score = round(100 * (0.8 * required_overlap + 0.2 * nice_overlap))
matched = user ∩ (required ∪ nice)
missing = (required ∪ nice) \ user      # required listed first
```

- Jobs with 0 extracted skills are excluded.
- Sort: score desc, then posted_at desc.
- Aggregate `topMissingSkills` = most frequent missing skills across the top N results.
- Keep the scoring function pure and heavily unit tested. (Embeddings/semantic matching = v2.)

### 3.8 API contracts [DEFAULT]

- `POST /api/resume` — multipart file or `{text}` → `{ resumeId, name, headline, skills[] }`
- `PATCH /api/resume/:id` — `{ skills: string[] }` (user edits)
- `DELETE /api/resume/:id` — hard delete resume + skills + file
- `POST /api/match` — `{ resumeId, remoteOnly=false, minScore=0, limit=20, cursor? }` → `{ jobs: [{job, score, matched[], missing[]}], topMissingSkills[], nextCursor }`
- `GET /api/cron/ingest` — requires `Authorization: Bearer $CRON_SECRET`

### 3.9 Security & privacy [CONSTRAINT]

- Validate file type by magic bytes, not extension; 5 MB cap
- Rate limit upload + match endpoints (per IP)
- Resume text encrypted at rest; auto-expire after 30 days unless saved to an account
- Never send PII (email, phone, address) to the LLM: strip with regex before extraction
- Secrets only in env vars; provide `.env.example`

---

## Phase 4 — UI/UX Design

### 4.1 Design direction: Neo-Brutalist (reference: "Joshua Dev" portfolio) [CONSTRAINT]

Match the reference design's vibe exactly: **flat color blocks, thick black borders, hard offset shadows, grid-paper texture, zero rounded corners, sticker details.** Everything looks like a printed zine/bento grid.

**Fonts (Google Fonts via `next/font`):**

- **Headings / logo / big labels:** `Archivo Black` (all caps, tight line-height ~0.95, tight letter-spacing)
- **Body, nav, buttons, chips, code-style text:** `Space Mono` (400 + 700). Nav links and buttons are UPPERCASE, 700, small (12–13px), letter-spacing 0.04em.
- Do not introduce any other typeface.

**Color tokens:**

```css
:root {
  --lime: #c4f04d; /* logo block, primary buttons, "matched", sidebar */
  --pink: #ff7a9c; /* hero panel, section label blocks, "missing" */
  --purple: #7a4dff; /* CTA blocks, skills label, tags, nav CTA */
  --ink: #000000; /* borders, shadows, text */
  --paper: #f5f3ee; /* page background */
  --white: #ffffff; /* cards */
  --grid: rgba(0, 0, 0, 0.12); /* grid-paper lines */
}
```

**Core style rules (apply everywhere):**

- Border: `3px solid var(--ink)` on every card, button, chip, input, and panel. Layout cells share borders (bento grid, no gaps between major sections).
- Shadow: hard offset, no blur: `box-shadow: 4px 4px 0 var(--ink)` (buttons/cards), `6px 6px 0` for large cards. On hover: translate(-2px,-2px) and grow shadow to 6px; on active: translate(2px,2px) and shadow 0.
- Radius: `0` everywhere. (Only exceptions: dots in carousel pagination, timeline bullets.)
- Grid-paper background on hero-left and purple CTA block:
  `background-image: linear-gradient(var(--grid) 1px, transparent 1px), linear-gradient(90deg, var(--grid) 1px, transparent 1px); background-size: 24px 24px;`
- Small "tag" labels: purple background, white Space Mono bold text, e.g. `HEY, I'M JOBIFY 👋`
- Layered image/card effect: a lime or pink offset rectangle behind the main hero card (stacked-frame look), plus a purple "code window" card overlapping its corner.
- Sticker: black-outlined pink **starburst** SVG in the bottom-right of the CTA block.
- Icon buttons: 40px square, white, 3px border, hard shadow.
- Tailwind: extend theme with the tokens above, `fontFamily: { display: ['Archivo Black'], mono: ['Space Mono'] }`, and custom `shadow-hard` / `shadow-hard-lg` utilities.

### 4.2 Page layout (mapped from the reference's sections) [DEFAULT: layout; CONSTRAINT: neo-brutalist look]

Full-width bento grid inside a 3px black outer frame, page background `--paper`.

1. **Top nav bar** — left: lime block logo `</> JOBIFY`; center: links `HOW IT WORKS · JOBS · SKILL GAPS · FAQ`; right: purple block button `UPLOAD RESUME →`.
2. **Hero (2 columns)**
   - Left (grid-paper bg): purple tag `HEY, I'M JOBIFY 👋`; giant Archivo Black heading **"FIND JOBS THAT FIT YOUR RESUME"**; mono subtext "It reads your resume, finds jobs that match your skills, and shows what you're missing."; buttons: lime `UPLOAD RESUME ↑` + white `TRY SAMPLE RESUME ↓`.
   - Right (pink panel): stacked-frame upload dropzone (white card, lime offset frame behind it, dashed inner border, "DROP PDF / DOCX HERE"), with a purple code-style card overlapping its corner showing a live preview, e.g. `> skills: ['Python','SQL','PyTorch','RAG']`.
3. **Skills strip** — purple label block `YOUR SKILLS →` on the left; right: horizontal row of extracted skills as icon + mono label, each in a bordered cell. Chips are editable (× remove, + add) on the review step.
4. **Results area (2 columns)**
   - Left (white, large): header `MATCHING JOBS` + count, optional `REMOTE ONLY` toggle, min-score filter, prev/next square pink arrow buttons. Below, **job cards**:
     - Pink image-style header strip showing match % huge (like the "24°C" panel): e.g. **92%** in Archivo Black.
     - Title (Archivo Black), company (mono), **matched chips** (lime fill), **missing chips** (white, dashed border, pink `+` icon), buttons `VIEW DETAILS →` and lime `APPLY ↗`.
     - Top-ranked job card uses purple background with white text.
     - Carousel dots / pagination below.
   - Right (lime column): title `SKILLS TO LEARN NEXT` (replaces "Certifications"). Stacked white bordered cards, one per top missing skill, showing skill name + "missing in 14 jobs". Bottom button `VIEW ALL SKILLS →`.
5. **How it works row (2 columns)**
   - Left pink block: `HOW IT WORKS →`
   - Middle white: vertical timeline with black bullets: **1 Upload resume**, **2 We pick out your skills**, **3 See jobs + what you're missing** (title in Archivo Black, mono body).
   - Right purple grid-paper CTA block: white Archivo Black text `READY TO FIND YOUR NEXT ROLE?`, white button `GET STARTED →`, starburst sticker bottom-right.
6. **Footer bar** — lime logo block left, centered `© 2026 Jobify`, right: square icon buttons (GitHub, etc.).

### 4.2b Required supporting pages

- **404 page** — brutalist style: giant Archivo Black `404`, pink block, mono copy "This page got lost. So did your job search.", lime button `BACK TO HOME →`.
- **Error page** (`error.tsx`) — same style, `SOMETHING BROKE`, retry button.
- **Privacy Policy** (`/privacy`) — what is collected (resume text, extracted skills), how it is processed (sent to OpenAI after PII stripping), retention (auto-delete after 30 days), how to delete, contact email.
- **Terms** (`/terms`) — acceptable use, no guarantee of job results/accuracy, third-party job listings belong to their sources, limitation of liability.
- **Contact** — real email from `NEXT_PUBLIC_CONTACT_EMAIL` env var, shown in footer and on privacy/terms pages. No placeholder addresses.
- **Resume deleted confirmation** — shown after the user deletes their resume (replaces a generic thank-you page).
- Footer links on every page: Privacy · Terms · Contact · job-source attribution.

### 4.2c Sticky mobile CTA

On screens < md, a fixed bottom bar (lime, 3px top border, hard shadow upward) with `UPLOAD RESUME ↑` on the landing page and `UPLOAD NEW RESUME` / `VIEW SKILL GAPS` on results. Add bottom padding to the page so it never covers content, and respect `env(safe-area-inset-bottom)`.

### 4.3 Components [DEFAULT]

`NavBar`, `HeroUpload` (stacked-frame dropzone + code card), `SkillsStrip`, `SkillChip` (variants: matched = lime fill, missing = white dashed + pink plus, neutral = white, editable), `JobCard` (variants: highlighted purple, default white), `MatchPercentPanel` (pink strip with giant %), `RemoteToggle` (square brutalist switch: black border, lime when ON, thumb is a black square), `SkillGapPanel`, `Timeline`, `CtaBlock` (grid bg + starburst), `IconButton`, `StickyMobileCta`, `HardButton` (variants: lime, white, purple), `EmptyState`.

### 4.4 Interaction details [DEFAULT]

- Buttons/cards: hover lifts (translate -2px, shadow grows); active presses down. Transition 100ms, `steps` or linear. No soft fades or blurs anywhere.
- Hovering a skill on the skills strip highlights the same skill chips across all job cards with a pink background.
- Optional: thick 3px black connector lines from skills strip to matching job cards on ≥ lg screens; hide on mobile.
- Mobile: bento grid collapses to a single column, keeping borders and shadows; nav collapses to a hamburger square button.
- Respect `prefers-reduced-motion`. Ensure text on lime/pink is black and text on purple is white (AA contrast).

---

## Phase 5 — Implementation (execute milestone by milestone)

### M0 Scaffold

- [ ] `create-next-app` (TS, Tailwind, App Router, ESLint)
- [ ] Add Drizzle, Zod, Vitest, Playwright
- [ ] `.env.example`: `DATABASE_URL`, `OPENAI_API_KEY`, `OPENAI_MODEL`, `CRON_SECRET`, `ENCRYPTION_KEY`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_ANALYTICS_DOMAIN`
- [ ] Install the guardrails from the kit before any feature code: `.github/workflows/ci.yml`, Husky hooks (`pre-commit`: lint-staged + typecheck, `pre-push`: tests), lint-staged config. CI must be green on `main` and required for merges.
- [ ] Copy `.agents/skills/` into the repo and confirm `AGENTS.md` references them
- [ ] Commit: `chore: scaffold`

### M1 Resume pipeline

- [ ] Parsers for PDF/DOCX/text with unit tests
- [ ] PII stripping util
- [ ] LLM extraction with Zod-validated structured output
- [ ] Skill normalization + `aliases.json` seeded with ≥ 300 common tech skills
- [ ] `POST/PATCH/DELETE /api/resume`
- [ ] Upload + skill review UI

### M2 Jobs pipeline

- [ ] Source adapters (Remotive, Arbeitnow) with recorded fixtures for tests
- [ ] Ingest: fetch → normalize → dedupe (`source+source_id`, then `content_hash`) → upsert
- [ ] Mark jobs inactive if missing from latest fetch for 7 days
- [ ] Job skill extraction with caching
- [ ] Cron endpoint + manual `pnpm ingest` script

### M3 Matching

- [ ] `score.ts` pure function + table-driven tests (full match, no match, only nice-to-have, empty job skills)
- [ ] `POST /api/match` with pagination
- [ ] Top-missing-skills aggregation

### M4 UI

- [ ] Build components per Phase 4
- [ ] Results page wired to `/api/match`
- [ ] Connector SVG lines + hover linking
- [ ] Responsive + a11y pass

### M5 Hardening

- [ ] Rate limiting, file validation, encryption, expiry job
- [ ] Error boundaries + empty states
- [ ] Structured logging (no PII)

### M5.5 Launch Readiness (all must pass before M6)

**SEO / metadata**

- [x] Unique `<title>` and meta description for the public home, privacy, and terms pages. Search results are a section on the home page, so they share its document metadata.
- [x] Open Graph + Twitter card image (1200x630, neo-brutalist style), plus `og:title`, `og:description`, `og:url`
- [x] Full favicon set: `favicon.ico`, `icon.png`, `apple-icon.png` (180x180), web manifest with 192/512 icons
- [x] `app/robots.ts` (allow all, disallow `/api/` and `/results` if it contains user data) pointing to the sitemap
- [x] `app/sitemap.ts` listing public pages only (never resume or result URLs)
- [x] Set `metadataBase` from `NEXT_PUBLIC_SITE_URL`; add canonical URLs

**Pages & UX**

- [x] Custom `not-found.tsx` (404) and `error.tsx` per Phase 4.2b
- [x] `/privacy` and `/terms` pages with product-data disclosures, linked from footer; jurisdiction-specific disclosures still need review.
- [x] Real contact email via `NEXT_PUBLIC_CONTACT_EMAIL` (build warns if unset in production; no placeholder text)
- [x] CTA visible above the fold on desktop and mobile (verified at 375x667 and 1440x900)
- [x] Sticky mobile CTA per Phase 4.2c
- [x] Alt text on every `<img>`/`next/image` (decorative images use `alt=""`); `jsx-a11y/alt-text` lint rule enabled
- [x] Loading states (skeletons) on upload, extraction, and results; error states on every form and API failure
- [x] Resume-deleted confirmation screen
- [x] Mobile breakpoints verified at 375, 768, 1024, 1440

**Analytics**

- [ ] Configure the optional cookieless analytics domain; the five fixed events are implemented and never include resume content or skills. Analytics stays inactive until an owner-configured domain is present.
- [x] No cookie banner is needed while no non-essential tracker is enabled. **If any non-essential cookie or tracker is added later, add a consent banner first.**

**Verification**

- [ ] Lighthouse (mobile) on home + results: Performance, Accessibility, Best Practices, SEO all ≥ 90; preview access and a production-like public URL are still needed.
- [x] Playwright asserts 404 rendering, unique public page metadata, static endpoints/assets, viewport layout, and a mocked resume-to-match flow. All seven assertions passed in installed Chrome; the Windows runner needed interruption during server cleanup. CI must confirm clean completion.
- [ ] Manually test share preview in an OG debugger after a publicly accessible deployment is available.

### M6 Deploy

- [ ] Vercel deploy, Supabase prod project, cron configured
- [ ] Basic uptime + error monitoring (e.g., Sentry free tier)

**Coding standards [DEFAULT]:** TypeScript strict, no `any`, small pure functions, Zod at every boundary, conventional commits, one PR-sized commit per checklist group.

---

## Phase 6 — Testing

| Level            | What                                                                                                    |
| ---------------- | ------------------------------------------------------------------------------------------------------- |
| Unit             | score.ts, normalize.ts, PII stripper, source normalizers, parsers                                       |
| Integration      | resume→skills pipeline with mocked LLM; ingest with fixtures; `/api/match` against seeded DB            |
| LLM eval         | `tests/eval/` — 20 sample resumes with labeled skills; report precision/recall; fail CI if recall < 80% |
| E2E (Playwright) | upload sample resume → edit skills → see results → toggle remote-only filter → delete resume            |
| Non-functional   | Lighthouse ≥ 90 perf/a11y on results page; 5 MB upload test; malformed/empty/scanned PDF cases          |

**Acceptance test (must pass):** Upload the sample "Mila Novak" resume (Python, SQL, PyTorch, RAG) → see ≥ 3 remote jobs, each showing correct matched + missing chips, ML Engineer ranked top, and a populated "skills to learn next" panel.

---

## Phase 7 — Deployment

- Environments: `local`, `preview` (per PR), `production`
- Migrations via Drizzle, run in CI before deploy
- Cron: ingest every 6 hours; expiry cleanup daily
- Rollback: Vercel instant rollback; migrations must be backward compatible for one release
- Observability: request logs, ingest job success/failure count, LLM cost per day logged

---

## Phase 8 — Maintenance & Roadmap

**v1.1:** save searches + email alerts, more job sources, review queue for `unknown` skills
**v1.2:** embeddings-based semantic matching, seniority/years-of-experience weighting
**v2:** learning-path suggestions for missing skills, resume improvement tips, salary filters

---

## Deliverables checklist for the agent

- [ ] Working app matching acceptance test above
- [ ] `README.md` (setup, env vars, scripts, architecture diagram)
- [ ] `docs/DECISIONS.md` (every ambiguity you resolved)
- [ ] `.env.example`
- [ ] Passing CI (lint, types, unit, e2e)
- [ ] Seed script with sample resume + fixture jobs so the demo works offline
