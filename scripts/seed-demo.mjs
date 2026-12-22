import { readFile } from "node:fs/promises";
import { loadEnvFile } from "node:process";
import postgres from "postgres";

if (!process.argv.includes("--apply")) {
  console.log("Demo seed not applied. Run `pnpm db:seed -- --apply` to write the sample jobs.");
  process.exit(0);
}

try {
  loadEnvFile(".env.local");
} catch {
  // Environment variables may already be set by the caller.
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is required in .env.local.");

const fixture = JSON.parse(
  await readFile(new URL("../tests/fixtures/mila-jobs.json", import.meta.url), "utf8"),
);
const sql = postgres(databaseUrl, { prepare: false });
const demoJobs = [
  { sourceId: "jobify-demo-ml-engineer", title: "ML Engineer", company: "Northstar Labs", location: "Remote", salary: "$120,000–$160,000", requirements: fixture[0].requirements },
  { sourceId: "jobify-demo-data-analyst", title: "Data Analyst", company: "Fieldnote", location: "Remote", salary: "$85,000–$110,000", requirements: fixture[1].requirements },
  { sourceId: "jobify-demo-backend-engineer", title: "Backend Engineer", company: "Signal Works", location: "Remote", salary: "$100,000–$140,000", requirements: fixture[2].requirements },
];

try {
  await sql.begin(async (tx) => {
    for (const job of demoJobs) {
      const [storedJob] = await tx`
        insert into public.jobs
          (source, source_id, title, company, location, is_remote, salary,
           description, apply_url, source_url, posted_at, content_hash,
           tags, active, skills_extracted_at)
        values
          ('remotive', ${job.sourceId}, ${job.title}, ${job.company},
           ${job.location}, true, ${job.salary},
           ${`Synthetic Jobify acceptance-test listing for ${job.title}.`},
           'https://example.invalid/apply', 'https://example.invalid/source',
           now(), md5(${job.sourceId}), array['demo'], true, now())
        on conflict (source, source_id) do update set
          title = excluded.title, company = excluded.company,
          location = excluded.location, is_remote = excluded.is_remote,
          salary = excluded.salary, description = excluded.description,
          content_hash = excluded.content_hash, active = true,
          skills_extracted_at = now(), last_seen_at = now()
        returning id
      `;
      if (!storedJob) throw new Error(`Could not seed ${job.title}.`);

      await tx`delete from public.job_skills where job_id = ${storedJob.id}`;
      for (const requirement of job.requirements) {
        const slug = requirement.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        const [skill] = await tx`
          insert into public.skills (slug, label, category, aliases)
          values (${slug}, ${requirement.name}, 'unknown', '{}')
          on conflict (slug) do update set label = excluded.label
          returning id
        `;
        if (!skill) throw new Error(`Could not seed skill ${requirement.name}.`);
        await tx`
          insert into public.job_skills (job_id, skill_id, importance)
          values (${storedJob.id}, ${skill.id}, ${requirement.importance})
          on conflict (job_id, skill_id) do update set importance = excluded.importance
        `;
      }
    }
  });
  console.log(`Seeded ${demoJobs.length} synthetic acceptance-test jobs.`);
} finally {
  await sql.end();
}
