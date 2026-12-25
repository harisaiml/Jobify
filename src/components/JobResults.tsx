"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { z } from "zod";
import { trackEvent } from "@/lib/analytics";
import { SaveSearch } from "@/components/SavedSearches";
import { BookmarkJob } from "@/components/JobTracker";
import type { SavedSearch as SavedSearchData } from "@/lib/saved-searches";
import { jobSourceLabels, jobSourceSchema } from "@/lib/jobs/source-names";

const matchResponseSchema = z.object({
  jobs: z.array(
    z.object({
      job: z.object({
        id: z.string().uuid(),
        source: jobSourceSchema,
        title: z.string(),
        company: z.string(),
        location: z.string(),
        isRemote: z.boolean(),
        workplaceType: z.enum(["remote", "hybrid", "onsite", "unknown"]),
        salary: z.string().nullable(),
        applyUrl: z.string().url(),
        sourceUrl: z.string().url(),
        postedAt: z.string().nullable(),
      }),
      score: z.number().int().min(0).max(100),
      matched: z.array(z.string()),
      missing: z.array(z.string()),
    }),
  ),
  total: z.number().int().nonnegative(),
  topMissingSkills: z.array(
    z.object({ name: z.string(), count: z.number().int().positive() }),
  ),
  nextCursor: z.string().nullable(),
});

type MatchResponse = z.infer<typeof matchResponseSchema>;

type Props = { skills: string[]; demo?: boolean; restored?: SavedSearchData };

const demoResults: MatchResponse = {
  jobs: [
    {
      job: {
        id: "00000000-0000-4000-8000-000000000001",
        source: "remotive",
        title: "ML Engineer",
        company: "Northstar Labs · Demo",
        location: "Remote",
        isRemote: true,
        workplaceType: "remote",
        salary: "$120,000–$160,000",
        applyUrl: "https://example.com/jobs/ml-engineer",
        sourceUrl: "https://example.com/jobs/ml-engineer",
        postedAt: null,
      },
      score: 100,
      matched: ["Python", "PyTorch", "SQL", "RAG"],
      missing: ["Kubernetes"],
    },
    {
      job: {
        id: "00000000-0000-4000-8000-000000000002",
        source: "arbeitnow",
        title: "Data Analyst",
        company: "Fieldnote · Demo",
        location: "Remote",
        isRemote: true,
        workplaceType: "remote",
        salary: "$85,000–$110,000",
        applyUrl: "https://example.com/jobs/data-analyst",
        sourceUrl: "https://example.com/jobs/data-analyst",
        postedAt: null,
      },
      score: 67,
      matched: ["SQL", "Python"],
      missing: ["Tableau", "Excel"],
    },
    {
      job: {
        id: "00000000-0000-4000-8000-000000000003",
        source: "remotive",
        title: "Backend Engineer",
        company: "Signal Works · Demo",
        location: "Remote",
        isRemote: true,
        workplaceType: "remote",
        salary: "$100,000–$140,000",
        applyUrl: "https://example.com/jobs/backend-engineer",
        sourceUrl: "https://example.com/jobs/backend-engineer",
        postedAt: null,
      },
      score: 27,
      matched: ["Python"],
      missing: ["PostgreSQL", "Docker"],
    },
  ],
  total: 3,
  topMissingSkills: [
    { name: "Kubernetes", count: 1 },
    { name: "Tableau", count: 1 },
    { name: "Docker", count: 1 },
  ],
  nextCursor: null,
};

export default function JobResults({ skills, demo = false, restored }: Props) {
  const [remoteOnly, setRemoteOnly] = useState(restored?.remoteOnly ?? false);
  const [minScore, setMinScore] = useState(restored?.minScore ?? 0);
  const [appliedFilters, setAppliedFilters] = useState<{
    remoteOnly: boolean;
    minScore: number;
  } | null>(null);
  const autoSearchStarted = useRef(false);
  const [results, setResults] = useState<MatchResponse | null>(
    demo ? demoResults : null,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const findJobs = useCallback(
    async (cursor?: string) => {
      if (demo) return;
      setLoading(true);
      setError("");
      try {
        const response = await fetch("/api/match", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            skills,
            remoteOnly,
            minScore,
            limit: 20,
            ...(cursor ? { cursor } : {}),
          }),
        });
        const payload: unknown = await response.json();
        if (!response.ok) {
          const message =
            typeof payload === "object" &&
            payload !== null &&
            "error" in payload &&
            typeof payload.error === "string"
              ? payload.error
              : "We couldn’t find matching jobs. Try again.";
          throw new Error(message);
        }
        const parsed = matchResponseSchema.safeParse(payload);
        if (!parsed.success)
          throw new Error(
            "The job list came back in an unexpected format. Try again.",
          );
        setResults((current) =>
          cursor && current
            ? { ...parsed.data, jobs: [...current.jobs, ...parsed.data.jobs] }
            : parsed.data,
        );
        if (!cursor) setAppliedFilters({ remoteOnly, minScore });
        if (!cursor) trackEvent("results_viewed");
      } catch (caught) {
        setError(
          caught instanceof Error
            ? caught.message
            : "We couldn’t find matching jobs. Try again.",
        );
      } finally {
        setLoading(false);
      }
    },
    [demo, minScore, remoteOnly, skills],
  );

  useEffect(() => {
    if (restored && !autoSearchStarted.current) {
      autoSearchStarted.current = true;
      void findJobs();
    }
  }, [restored, findJobs]);

  return (
    <section
      className="results-section"
      id="job-results"
      aria-labelledby="results-title"
      aria-busy={loading}
    >
      <div className="results-heading">
        <div>
          <p className="results-kicker">YOUR NEXT MOVE</p>
          <h2 id="results-title">Jobs that fit your skills.</h2>
          <p className="results-intro">
            Compare your strengths with each role and spot the skills to build
            next.
          </p>
          {!demo && (
            <a className="tracker-jump" href="#job-tracker">
              VIEW APPLICATION TRACKER ↓
            </a>
          )}
        </div>
        <div className="results-count" aria-live="polite">
          <strong>{results?.total ?? "—"}</strong>
          <span>{results ? "MATCHING ROLES" : "READY TO SEARCH"}</span>
        </div>
      </div>

      <div className="results-layout">
        <aside className="results-rail" aria-label="Job search settings">
          <div className="rail-section">
            <h3>Your search</h3>
            <p>
              {skills.length} reviewed{" "}
              {skills.length === 1 ? "skill" : "skills"}
            </p>
            <ul className="search-skill-list">
              {skills.map((skill) => (
                <li key={skill}>{skill}</li>
              ))}
            </ul>
          </div>
          <div className="rail-section filter-section">
            <h3>Refine results</h3>
            <label className="toggle-row">
              <input
                type="checkbox"
                checked={remoteOnly}
                onChange={(event) => setRemoteOnly(event.target.checked)}
              />
              <span className="toggle-mark" aria-hidden="true" />
              <span>Remote roles only</span>
            </label>
            <label className="field-label score-filter" htmlFor="minimum-score">
              Minimum match
              <span className="range-value">{minScore}%</span>
              <input
                id="minimum-score"
                type="range"
                min="0"
                max="90"
                step="10"
                value={minScore}
                onChange={(event) => setMinScore(Number(event.target.value))}
              />
            </label>
          </div>
          <button
            className="hard-button button-lime search-button"
            type="button"
            onClick={() => void findJobs()}
            disabled={loading || skills.length === 0}
          >
            {loading
              ? results
                ? "UPDATING…"
                : "FINDING ROLES…"
              : results
                ? "UPDATE RESULTS ↑"
                : "SEARCH JOBS ↑"}
          </button>
          <p className="score-note">
            Required skills carry more weight than preferred skills.
          </p>
          {!demo && appliedFilters && (
            <SaveSearch skills={skills} {...appliedFilters} />
          )}
        </aside>

        <div className="results-main">
          {error && (
            <p className="results-error" role="alert">
              {error}
            </p>
          )}
          {loading && !results && (
            <div
              className="result-skeleton-list"
              role="status"
              aria-label="Finding matching roles"
            >
              <span className="sr-only">Finding matching roles.</span>
              {[0, 1, 2].map((item) => (
                <div className="result-skeleton" key={item}>
                  <span />
                  <span />
                  <span />
                </div>
              ))}
            </div>
          )}
          {!results && !loading && (
            <div className="results-empty" role="status">
              <span className="empty-mark" aria-hidden="true">
                ↗
              </span>
              <h3>Your next role starts here.</h3>
              <p>
                Search to see a ranked list of jobs, the skills you already
                match, and the ones you could learn next.
              </p>
            </div>
          )}
          {results && (
            <div className="results-columns">
              <div className="results-list-column">
                <div className="results-summary">
                  <span>
                    {results.total === 0
                      ? "No roles meet these filters yet."
                      : `Showing ${results.jobs.length} of ${results.total} matching roles`}
                  </span>
                  {results.total > 0 && (
                    <span>{remoteOnly ? "REMOTE ONLY" : "ALL WORK MODES"}</span>
                  )}
                </div>
                {results.total === 0 ? (
                  <div className="results-empty compact-empty" role="status">
                    <span className="empty-mark" aria-hidden="true">
                      ⌕
                    </span>
                    <h3>Widen your search.</h3>
                    <p>
                      Lower the minimum match score or check whether more
                      listings are still being prepared.
                    </p>
                  </div>
                ) : (
                  <div className="job-list">
                    {results.jobs.map((result, index) => (
                      <article
                        className={
                          index === 0 ? "job-card featured-job" : "job-card"
                        }
                        key={result.job.id}
                      >
                        <div className="job-card-top">
                          <div>
                            <p className="job-company">{result.job.company}</p>
                            <h3>{result.job.title}</h3>
                            <p className="job-location">
                              {result.job.location}
                              {result.job.salary
                                ? ` · ${result.job.salary}`
                                : ""}
                            </p>
                            <p className="workplace-badge">
                              {workplaceLabel(result.job.workplaceType)}
                            </p>
                          </div>
                          <div
                            className="match-stamp"
                            aria-label={`${result.score}% match`}
                          >
                            <strong>
                              {result.score}
                              <span>%</span>
                            </strong>
                            <small>MATCH</small>
                          </div>
                        </div>
                        <div className="job-skill-groups">
                          <div className="job-skill-group">
                            <h4>YOU MATCH</h4>
                            {result.matched.length ? (
                              <ul>
                                {result.matched.map((skill) => (
                                  <li className="matched-chip" key={skill}>
                                    {skill}
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p className="skill-empty">
                                No direct skill matches yet.
                              </p>
                            )}
                          </div>
                          <div className="job-skill-group missing-group">
                            <h4>SKILLS TO BUILD</h4>
                            {result.missing.length ? (
                              <ul>
                                {result.missing.map((skill) => (
                                  <li className="missing-chip" key={skill}>
                                    {skill}
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p className="skill-empty">
                                You cover every listed skill.
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="job-card-actions">
                          <a
                            className="job-source-link"
                            href={result.job.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {result.job.source === "yubhub"
                              ? "Data by YubHub"
                              : `Listing via ${jobSourceLabels[result.job.source]}`}
                          </a>
                          <a
                            className="hard-button button-white apply-button"
                            href={result.job.applyUrl}
                            target="_blank"
                            rel="noreferrer"
                            onClick={() => trackEvent("apply_clicked")}
                          >
                            VIEW ROLE ↗
                          </a>
                          {!demo && <BookmarkJob listing={result.job} />}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
                {results.nextCursor && (
                  <button
                    className="hard-button button-purple more-button"
                    type="button"
                    onClick={() =>
                      void findJobs(results.nextCursor ?? undefined)
                    }
                    disabled={loading}
                  >
                    {loading ? "LOADING MORE…" : "LOAD MORE JOBS ↑"}
                  </button>
                )}
              </div>
              {results.topMissingSkills.length > 0 && (
                <aside className="learn-panel" aria-labelledby="learn-title">
                  <div className="learn-heading">
                    <span className="learn-star" aria-hidden="true">
                      ✳
                    </span>
                    <div>
                      <p>YOUR SKILLS TO LEARN NEXT</p>
                      <h3 id="learn-title">Build toward more roles.</h3>
                    </div>
                  </div>
                  <ul>
                    {results.topMissingSkills
                      .slice(0, 6)
                      .map((skill, index) => (
                        <li key={skill.name}>
                          <span className="learn-rank">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <strong>{skill.name}</strong>
                          <span>
                            {skill.count} {skill.count === 1 ? "role" : "roles"}
                          </span>
                        </li>
                      ))}
                  </ul>
                  <p>Skills that appear most often in the roles above.</p>
                </aside>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function workplaceLabel(type: "remote" | "hybrid" | "onsite" | "unknown") {
  switch (type) {
    case "remote":
      return "Remote";
    case "hybrid":
      return "Hybrid";
    case "onsite":
      return "On-site";
    default:
      return "Work mode not specified";
  }
}
