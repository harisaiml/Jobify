"use client";

import { useEffect, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { z } from "zod";
import JobResults from "@/components/JobResults";
import ResumeTips from "@/components/ResumeTips";
import SiteFooter from "@/components/SiteFooter";
import { SavedSearches } from "@/components/SavedSearches";
import { JobTracker } from "@/components/JobTracker";
import WorkspaceSettings, {
  useWorkspacePreferences,
} from "@/components/WorkspaceSettings";
import Image from "next/image";
import type { SavedSearch } from "@/lib/saved-searches";
import { trackEvent } from "@/lib/analytics";

const resumeProfileSchema = z.object({
  name: z.string(),
  headline: z.string(),
  skills: z.array(z.object({ name: z.string(), evidence: z.string() })),
});
const previewResponseSchema = z.object({ profile: resumeProfileSchema });
const savedResumeResponseSchema = z.object({
  resumeId: z.string().uuid(),
  profile: resumeProfileSchema,
});
type ResumeProfile = z.infer<typeof resumeProfileSchema>;

type InputMode = "file" | "text";

export default function ResumeUploadFlow() {
  const preferences = useWorkspacePreferences();
  const [sessionResumes, setSessionResumes] = useState<
    { id: string; profile: ResumeProfile }[]
  >([]);
  const [workspaceNotice, setWorkspaceNotice] = useState("");
  const [mode, setMode] = useState<InputMode>("file");
  const [file, setFile] = useState<File | null>(null);
  const [resumeText, setResumeText] = useState("");
  const [profile, setProfile] = useState<ResumeProfile | null>(null);
  const [resumeId, setResumeId] = useState<string | null>(null);
  const [newSkill, setNewSkill] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(true);
  const [showMatches, setShowMatches] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const [restoredSearch, setRestoredSearch] = useState<SavedSearch | null>(
    null,
  );

  useEffect(() => {
    if (restoredSearch) {
      document
        .getElementById("job-results")
        ?.scrollIntoView({ block: "start" });
    }
  }, [restoredSearch]);

  function trySample() {
    setRestoredSearch(null);
    setProfile({
      name: "Mila Novak",
      headline: "Machine learning engineer",
      skills: ["Python", "SQL", "PyTorch", "RAG"].map((name) => ({
        name,
        evidence: "Sample profile",
      })),
    });
    setResumeId(null);
    setSaved(true);
    setDemoMode(true);
    setShowMatches(true);
    setDeleted(false);
    setError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (mode === "file" && !file) {
      setError("Choose a PDF or DOCX file first.");
      return;
    }
    if (file && file.size > 5 * 1024 * 1024) {
      setError("Choose a file smaller than 5 MB.");
      return;
    }
    if (mode === "text" && !resumeText.trim()) {
      setError("Paste your resume text first.");
      return;
    }

    setLoading(true);
    try {
      const response =
        mode === "file" && file
          ? await fetch("/api/resume", {
              method: "POST",
              body: createFormData(file),
            })
          : await fetch("/api/resume", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ text: resumeText }),
            });
      const result: unknown = await response.json();
      if (!response.ok) {
        const message =
          typeof result === "object" &&
          result !== null &&
          "error" in result &&
          typeof result.error === "string"
            ? result.error
            : "We couldn’t process this resume. Try again.";
        throw new Error(message);
      }

      const parsedResult = savedResumeResponseSchema.safeParse(result);
      if (!parsedResult.success)
        throw new Error("We couldn’t process this resume. Try again.");
      setProfile(parsedResult.data.profile);
      setRestoredSearch(null);
      setResumeId(parsedResult.data.resumeId);
      setSessionResumes((current) => [
        { id: parsedResult.data.resumeId, profile: parsedResult.data.profile },
        ...current.filter((item) => item.id !== parsedResult.data.resumeId),
      ]);
      setDemoMode(false);
      setSaved(true);
      setShowMatches(false);
      setDeleted(false);
      trackEvent("resume_uploaded");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "We couldn’t process this resume. Try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  function addSkill(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" || !profile || !newSkill.trim()) return;
    event.preventDefault();
    const skill = newSkill.trim();
    if (
      !profile.skills.some(
        (item) => item.name.toLowerCase() === skill.toLowerCase(),
      )
    ) {
      setProfile({
        ...profile,
        skills: [...profile.skills, { name: skill, evidence: "Added by you" }],
      });
      setSaved(false);
      setShowMatches(false);
    }
    setNewSkill("");
  }

  function removeSkill(name: string) {
    if (profile) {
      setProfile({
        ...profile,
        skills: profile.skills.filter((skill) => skill.name !== name),
      });
      setSaved(false);
      setShowMatches(false);
    }
  }

  async function persistSkills(
    skillsToSave: ResumeProfile,
  ): Promise<ResumeProfile> {
    if (!resumeId)
      throw new Error("Upload your resume again before saving changes.");
    const response = await fetch(`/api/resume/${resumeId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ skills: skillsToSave.skills }),
    });
    const result: unknown = await response.json();
    if (!response.ok) {
      const message =
        typeof result === "object" &&
        result !== null &&
        "error" in result &&
        typeof result.error === "string"
          ? result.error
          : "We couldn’t save your skills. Try again.";
      throw new Error(message);
    }
    const parsedResult = previewResponseSchema.safeParse(result);
    if (!parsedResult.success)
      throw new Error(
        "The saved skill list came back in an unexpected format.",
      );
    setProfile(parsedResult.data.profile);
    setSessionResumes((current) =>
      current.map((item) =>
        item.id === resumeId
          ? { ...item, profile: parsedResult.data.profile }
          : item,
      ),
    );
    setSaved(true);
    return parsedResult.data.profile;
  }

  async function saveSkills() {
    if (!profile || !resumeId) return;
    setSaving(true);
    setError("");
    try {
      await persistSkills(profile);
      trackEvent("skills_confirmed");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "We couldn’t save your skills. Try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function findMatchingJobs() {
    if (!profile || profile.skills.length === 0) return;
    setSaving(true);
    setError("");
    try {
      const readyProfile = saved ? profile : await persistSkills(profile);
      setProfile(readyProfile);
      setShowMatches(true);
      trackEvent("skills_confirmed");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "We couldn’t save your skills. Try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteResume() {
    if (!resumeId) {
      setProfile(null);
      return;
    }
    setSaving(true);
    setError("");
    try {
      const response = await fetch(`/api/resume/${resumeId}`, {
        method: "DELETE",
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const message =
          typeof result === "object" &&
          result !== null &&
          "error" in result &&
          typeof result.error === "string"
            ? result.error
            : "We couldn’t delete this resume. Try again.";
        throw new Error(message);
      }
      setProfile(null);
      setSessionResumes((current) =>
        current.filter((item) => item.id !== resumeId),
      );
      setWorkspaceNotice("Resume deleted.");
      setResumeId(null);
      setShowMatches(false);
      setNewSkill("");
      setFile(null);
      setResumeText("");
      setSaved(true);
      setDeleted(true);
      trackEvent("resume_deleted");
    } catch (caught) {
      setWorkspaceNotice("Couldn’t delete this resume. Try again.");
      setError(
        caught instanceof Error
          ? caught.message
          : "We couldn’t delete this resume. Try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  function startAnotherResume() {
    if (!saved && !window.confirm("Discard unsaved skill edits?")) return;
    setProfile(null);
    setResumeId(null);
    setFile(null);
    setResumeText("");
    setShowMatches(false);
    setDemoMode(false);
    setSaved(true);
    setDeleted(false);
    setError("");
    setWorkspaceNotice("");
    document
      .getElementById("resume-upload")
      ?.scrollIntoView({ block: "start" });
  }

  function openSessionResume(id: string) {
    const item = sessionResumes.find((resume) => resume.id === id);
    if (!item || (!saved && !window.confirm("Discard unsaved skill edits?")))
      return;
    setProfile(item.profile);
    setResumeId(id);
    setSaved(true);
    setDemoMode(false);
    setShowMatches(false);
    setDeleted(false);
    setError("");
    document
      .getElementById("resume-upload")
      ?.scrollIntoView({ block: "start" });
  }

  async function removeSessionResume(id: string) {
    if (!window.confirm("Permanently delete this resume?")) return;
    if (id === resumeId) {
      await deleteResume();
      return;
    }
    try {
      const response = await fetch(`/api/resume/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Delete failed");
      setSessionResumes((current) => current.filter((item) => item.id !== id));
      setWorkspaceNotice("Resume deleted.");
    } catch {
      setWorkspaceNotice("Couldn’t delete that resume. Try again.");
    }
  }

  return (
    <main className="shell" data-workspace-theme={preferences.theme}>
      <header className="topbar">
        <a className="brand" href="#home" aria-label="Jobify home">
          &lt;/&gt; JOBIFY
        </a>
        <a className="tracker-jump" href="#job-tracker">
          APPLICATION TRACKER ↓
        </a>
        <a className="tracker-jump workspace-jump" href="#workspace">
          {preferences.image && (
            <Image
              src={preferences.image}
              alt=""
              width={32}
              height={32}
              unoptimized
            />
          )}
          {preferences.name || "PROFILE & SETTINGS"} ↓
        </a>
      </header>

      <section className="resume-hero" id="home" aria-labelledby="hero-title">
        <div className="resume-copy">
          <p className="tag">A BETTER FIRST STEP</p>
          <h1 id="hero-title">Find work that fits your skills.</h1>
          <p className="intro">
            Share a resume and Jobify will pick out your professional skills.
            Review your list, then compare it with remote, hybrid, and on-site
            roles.
          </p>
          <p className="privacy-note">
            <strong>Privacy first.</strong> We remove your email, phone number,
            and street address before skill extraction. Your original resume is
            encrypted when saved.
          </p>
        </div>

        <section
          className="upload-panel"
          id="resume-upload"
          aria-label="Resume upload and skill review"
        >
          {profile ? (
            <div className="skill-review">
              <div className="panel-heading">
                <span>YOUR SKILL LIST</span>
                <span>02 / 03</span>
              </div>
              <h2>{profile.name || "Your profile"}</h2>
              {profile.headline && (
                <p className="profile-headline">{profile.headline}</p>
              )}
              <ResumeTips />
              {profile.skills.length > 0 ? (
                <ul className="skill-list">
                  {profile.skills.map((skill) => (
                    <li className="review-skill" key={skill.name}>
                      <span>{skill.name}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${skill.name}`}
                        onClick={() => removeSkill(skill.name)}
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="empty-skills">
                  No specific skills were found. Add one below or try another
                  resume.
                </p>
              )}
              <label className="field-label" htmlFor="add-skill">
                ADD A SKILL
              </label>
              <input
                id="add-skill"
                className="text-input"
                value={newSkill}
                onChange={(event) => setNewSkill(event.target.value)}
                onKeyDown={addSkill}
                placeholder="Type a skill and press Enter"
              />
              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}
              <p className="draft-note" role="status">
                {saved
                  ? "Saved encrypted. Delete this resume any time."
                  : "Your edits are ready to save."}
              </p>
              <button
                className="hard-button button-lime submit-button"
                type="button"
                onClick={saveSkills}
                disabled={saving || saved}
              >
                {saving
                  ? "SAVING…"
                  : saved
                    ? "SKILLS SAVED ✓"
                    : "SAVE SKILLS ↑"}
              </button>
              <button
                className="hard-button button-purple submit-button"
                type="button"
                onClick={() => void findMatchingJobs()}
                disabled={saving || profile.skills.length === 0}
              >
                {saving ? "SAVING YOUR SKILLS…" : "FIND MATCHING JOBS ↑"}
              </button>
              {profile.skills.length === 0 && (
                <p className="search-hint">
                  Add at least one skill before looking for roles.
                </p>
              )}
              <button
                className="hard-button button-white"
                type="button"
                onClick={deleteResume}
                disabled={saving}
              >
                DELETE RESUME / START OVER
              </button>
            </div>
          ) : (
            <>
              {deleted && (
                <p className="delete-confirmation" role="status">
                  Your resume and saved skills have been deleted.
                </p>
              )}
              <div className="panel-heading">
                <span>START WITH YOUR RESUME</span>
                <span>01 / 03</span>
              </div>
              <div
                className="mode-tabs"
                role="group"
                aria-label="Resume input type"
              >
                <button
                  type="button"
                  aria-pressed={mode === "file"}
                  className={mode === "file" ? "mode-tab active" : "mode-tab"}
                  onClick={() => {
                    setMode("file");
                    setError("");
                  }}
                >
                  UPLOAD FILE
                </button>
                <button
                  type="button"
                  aria-pressed={mode === "text"}
                  className={mode === "text" ? "mode-tab active" : "mode-tab"}
                  onClick={() => {
                    setMode("text");
                    setError("");
                  }}
                >
                  PASTE TEXT
                </button>
              </div>
              <form onSubmit={handleSubmit} aria-busy={loading}>
                {mode === "file" ? (
                  <label className="file-drop" htmlFor="resume-file">
                    <span className="file-symbol" aria-hidden="true">
                      ↑
                    </span>
                    <strong>{file ? file.name : "DROP PDF / DOCX HERE"}</strong>
                    <span>
                      {file
                        ? "Choose a different file"
                        : "or select a file · max 5 MB"}
                    </span>
                    <input
                      id="resume-file"
                      type="file"
                      accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      onChange={(event) =>
                        setFile(event.target.files?.[0] ?? null)
                      }
                    />
                  </label>
                ) : (
                  <label className="field-label" htmlFor="resume-text">
                    PASTE YOUR RESUME
                    <textarea
                      id="resume-text"
                      className="text-input text-area"
                      maxLength={100_000}
                      value={resumeText}
                      onChange={(event) => setResumeText(event.target.value)}
                      placeholder="Paste the text from your resume here."
                    />
                  </label>
                )}
                {error && (
                  <p className="form-error" role="alert">
                    {error}
                  </p>
                )}
                <button
                  className="hard-button button-lime submit-button"
                  type="submit"
                  disabled={loading}
                >
                  {loading ? "READING YOUR RESUME…" : "EXTRACT MY SKILLS ↑"}
                </button>
                {loading && (
                  <div className="upload-skeleton" role="status">
                    <span className="sr-only">
                      Reading your resume and identifying skills.
                    </span>
                    <span />
                    <span />
                    <span />
                  </div>
                )}
              </form>
              <button
                className="hard-button button-white submit-button"
                type="button"
                onClick={trySample}
              >
                TRY SAMPLE PROFILE ↓
              </button>
              <p className="draft-note">
                Direct contact details are removed before skill extraction. Your
                original resume is encrypted when saved.
              </p>
            </>
          )}
        </section>
      </section>

      {!profile && (
        <SavedSearches onOpen={(search) => setRestoredSearch({ ...search })} />
      )}
      {!profile && restoredSearch && (
        <>
          <div className="restored-search-heading">
            <p>
              Opened search: <strong>{restoredSearch.name}</strong>
            </p>
            <button
              className="hard-button button-white"
              type="button"
              onClick={() => setRestoredSearch(null)}
            >
              CLOSE SEARCH
            </button>
          </div>
          <JobResults
            key={restoredSearch.id}
            skills={restoredSearch.skills}
            restored={restoredSearch}
          />
        </>
      )}
      {showMatches && profile && (
        <JobResults
          key={profile.skills.map((skill) => skill.name).join("|")}
          skills={profile.skills.map((skill) => skill.name)}
          demo={demoMode}
        />
      )}

      <JobTracker />
      <WorkspaceSettings
        resumes={sessionResumes.map((item) => ({
          id: item.id,
          name: item.profile.name || "Untitled resume",
        }))}
        onAddResume={startAnotherResume}
        onOpenResume={openSessionResume}
        onRemoveResume={removeSessionResume}
      />
      {workspaceNotice && (
        <p className="workspace-notice" role="status">
          {workspaceNotice}
        </p>
      )}
      <SiteFooter />
      {profile && showMatches ? (
        <div className="sticky-mobile-cta-group">
          <button
            className="sticky-mobile-cta sticky-secondary"
            type="button"
            onClick={() => {
              if (window.confirm("Delete your saved resume and start again?"))
                void deleteResume();
            }}
          >
            UPLOAD NEW RESUME
          </button>
          <a className="sticky-mobile-cta" href="#job-results">
            VIEW SKILL GAPS ↑
          </a>
        </div>
      ) : (
        <a
          className="sticky-mobile-cta"
          href="#resume-upload"
          onClick={
            profile
              ? (event) => {
                  event.preventDefault();
                  void findMatchingJobs();
                }
              : undefined
          }
        >
          {profile ? "FIND MATCHING JOBS ↑" : "UPLOAD RESUME ↑"}
        </a>
      )}
    </main>
  );
}

function createFormData(file: File): FormData {
  const body = new FormData();
  body.set("file", file);
  return body;
}
