"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import {
  applicationStatuses,
  bookmarkListing,
  getTrackerSnapshot,
  readTrackedJobs,
  subscribeToTracker,
  writeTrackedJobs,
} from "@/lib/job-tracker";
import type { ApplicationStatus, TrackedListing } from "@/lib/job-tracker";

const emptySnapshot = () => "[]";

function useTrackedJobs() {
  const snapshot = useSyncExternalStore(
    subscribeToTracker,
    getTrackerSnapshot,
    emptySnapshot,
  );
  return useMemo(() => readTrackedJobs(snapshot), [snapshot]);
}

export function BookmarkJob({ listing }: { listing: TrackedListing }) {
  const jobs = useTrackedJobs();
  const [message, setMessage] = useState("");
  const saved = jobs.some((job) => job.id === listing.id);

  function save() {
    try {
      bookmarkListing(listing);
      setMessage("Role saved to your tracker.");
    } catch (error) {
      setMessage(
        error instanceof Error && error.message.includes("tracker is full")
          ? error.message
          : "Couldn’t save this role. Check browser storage settings.",
      );
    }
  }

  return (
    <div className="bookmark-control">
      {saved ? (
        <a className="hard-button button-white" href="#job-tracker">
          SAVED ✓
        </a>
      ) : (
        <button
          className="hard-button button-white"
          type="button"
          onClick={save}
        >
          SAVE ROLE +
        </button>
      )}
      {message && <span role="status">{message}</span>}
    </div>
  );
}

export function JobTracker() {
  const jobs = useTrackedJobs();
  const [message, setMessage] = useState("");

  function update(id: string, status?: ApplicationStatus) {
    try {
      const current = readTrackedJobs(getTrackerSnapshot());
      writeTrackedJobs(
        status
          ? current.map((job) => (job.id === id ? { ...job, status } : job))
          : current.filter((job) => job.id !== id),
      );
      setMessage(status ? "Application status updated." : "Role removed.");
    } catch {
      setMessage(
        "Couldn’t update your tracker. Check browser storage settings.",
      );
    }
  }

  return (
    <section
      className="job-tracker"
      id="job-tracker"
      aria-labelledby="tracker-title"
    >
      <div className="tracker-heading">
        <div>
          <p className="results-kicker">YOUR WORKSPACE</p>
          <h2 id="tracker-title">Application tracker</h2>
        </div>
        <strong className="tracker-count">{jobs.length} SAVED</strong>
      </div>
      <p>
        Save roles from search results and update their status as you apply.
      </p>
      <p className="tracker-note">
        Stored on this device. Saved listings may expire.
      </p>
      {jobs.length > 0 ? (
        <ul className="tracker-list">
          {jobs.map((job) => (
            <li key={job.id}>
              <div>
                <p className="job-company">{job.company}</p>
                <h3>{job.title}</h3>
                {job.source === "yubhub" && (
                  <a
                    className="job-source-link"
                    href="https://yubhub.co"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Data by YubHub
                  </a>
                )}
                {job.source === "jobicy" && (
                  <a
                    className="job-source-link"
                    href={job.applyUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Listing via Jobicy
                  </a>
                )}
              </div>
              <div className="tracker-actions">
                <label>
                  Status
                  <select
                    value={job.status}
                    onChange={(event) => {
                      const status = applicationStatuses.find(
                        (option) => option === event.target.value,
                      );
                      if (status) update(job.id, status);
                    }}
                  >
                    {applicationStatuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </label>
                <a
                  className="hard-button button-lime"
                  href={job.applyUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  VIEW ROLE ↗
                </a>
                <button
                  className="hard-button button-white"
                  type="button"
                  aria-label={`Remove ${job.title} at ${job.company}`}
                  onClick={() => update(job.id)}
                >
                  REMOVE
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="tracker-empty">
          No saved roles yet. Choose Save role on a job card to start tracking.
        </p>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
