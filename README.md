# Jobify

<p align="center">
  <img src="public/jobify-cover.svg" alt="Jobify turns the skills you already have into a clearer path to work" width="100%" />
</p>

<p align="center"><strong>Make your next move make sense.</strong><br />See what you already bring to a role—and what you could learn next.</p>

<p align="center">
  <a href="#what-it-does">What it does</a> ·
  <a href="#run-it-locally">Run it locally</a> ·
  <a href="#how-it-works">How it works</a>
</p>

---

Job searching can feel like guessing which parts of your experience count. Jobify reads a resume, turns it into an editable list of skills, and helps connect that list to remote, hybrid, and on-site roles. Each match shows the overlap and the skills you may want to build next.

## What it does

- Upload a PDF or DOCX resume, or paste resume text.
- Review, add, or remove the skills Jobify finds.
- Explore remote, hybrid, and on-site roles against the skills you chose; use the remote-only filter if that is what you want.
- Discover listings across more industries through Remotive, Arbeitnow, Jobicy, and YubHub.
- See matched and missing skills for each role, plus common skills to learn next.
- Save a search on this device and reopen it later with its reviewed skills and filters.
- Bookmark roles and track application progress on this device.
- Customize your display name, profile image and color palette in this browser. Manage resumes during the current page session from Profile & Settings.
- Keep resume content encrypted while stored, remove contact details before automated analysis, and delete saved data on request.

## Run it locally

### Requirements

- Node.js 20.12 or newer
- pnpm
- A Postgres database
- The private configuration values listed in `.env.example`

### Setup

1. Clone the repository and enter its folder.
2. Copy `.env.example` to `.env.local` and fill in the values for your local database, encryption key, scheduled task secret, and extraction service. Keep `.env.local` private.
3. Install packages with `pnpm install`.
4. Apply database migrations with `pnpm db:migrate`.
5. Load synthetic matching jobs with `pnpm db:seed -- --apply` when you want to exercise the acceptance flow. The seed command requires the explicit `--apply` flag and upserts only its three demo listings.
6. Start Jobify with `pnpm dev` and open <http://localhost:3000>.

Useful commands:

```bash
pnpm dev         # start the local app
pnpm lint        # check code style
pnpm typecheck   # check TypeScript
pnpm test        # run unit tests
pnpm db:seed -- --apply # add synthetic acceptance-test jobs
pnpm test:e2e    # run browser checks
pnpm build       # create a production build
```

## How it works

The app checks and parses a resume, removes direct contact details before analysis, validates the extracted skills, and lets the person review them. The complete resume payload is encrypted before storage and set to expire automatically. Search results are held in the current page session.

The code is organized so the main flow is easy to follow:

- `src/app/` contains pages and request handlers.
- `src/components/` contains the upload and results experience.
- `src/lib/resume/` handles parsing, privacy filtering, extraction, encryption, and deletion.
- `src/lib/skills/` normalizes skill names.
- `src/lib/jobs/` validates and imports job listings across available work modes.
- `src/lib/match/` compares chosen skills with job requirements.
- `tests/` contains unit and browser checks.

## Project status

The project is being built in milestones. Resume upload, skill review, privacy controls, multi-mode job ingestion, and matching are implemented; launch and deployment configuration still need environment-specific setup. See [`docs/plans/`](docs/plans/) for the milestone notes and [`docs/DECISIONS.md`](docs/DECISIONS.md) for decisions made while building.

## Privacy

Resume text can contain personal information. Jobify is designed to remove email addresses, phone numbers, and street addresses before analysis, encrypt the complete resume while stored, avoid putting resume content in logs, expire saved resumes, and support deletion. Keep your environment secrets private and review the privacy page in the running app for the current service details.

## Contributing

Issues and focused pull requests are welcome. Please include or update tests when changing behavior, and run `pnpm lint`, `pnpm typecheck`, and `pnpm test` before submitting.
