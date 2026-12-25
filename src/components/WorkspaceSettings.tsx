"use client";

import Image from "next/image";
import { useMemo, useState, useSyncExternalStore } from "react";
import type { FormEvent } from "react";
import {
  defaultPreferences,
  preferenceSnapshot,
  readPreferences,
  subscribeToPreferences,
  writePreferences,
} from "@/lib/workspace-preferences";

const emptySnapshot = () => "";
export function useWorkspacePreferences() {
  const raw = useSyncExternalStore(
    subscribeToPreferences,
    preferenceSnapshot,
    emptySnapshot,
  );
  return useMemo(() => readPreferences(raw), [raw]);
}

type Props = {
  resumes: { id: string; name: string }[];
  onAddResume: () => void;
  onOpenResume: (id: string) => void;
  onRemoveResume: (id: string) => Promise<void>;
};

export default function WorkspaceSettings(props: Props) {
  const preferences = useWorkspacePreferences();
  const [notice, setNotice] = useState("");
  return (
    <SettingsForm
      key={JSON.stringify(preferences)}
      initial={preferences}
      onSaved={() => setNotice("Workspace preferences saved on this device.")}
      notice={notice}
      {...props}
    />
  );
}

function SettingsForm({
  initial,
  resumes,
  onAddResume,
  onOpenResume,
  onRemoveResume,
  onSaved,
  notice,
}: Props & {
  initial: ReturnType<typeof useWorkspacePreferences>;
  onSaved: () => void;
  notice: string;
}) {
  const [draft, setDraft] = useState(initial);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      writePreferences(draft);
      onSaved();
      setMessage("Workspace preferences saved on this device.");
    } catch {
      setMessage("Couldn’t save preferences. Check browser storage settings.");
    }
  }

  async function imageSelected(file?: File) {
    if (!file) return;
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size > 250_000
    ) {
      setMessage("Choose a PNG, JPEG or WebP image under 250 KB.");
      return;
    }
    try {
      const result = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () =>
          typeof reader.result === "string" ? resolve(reader.result) : reject();
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      setDraft((current) => ({ ...current, image: result }));
      setMessage("Image added to your draft. Save changes to keep it.");
    } catch {
      setMessage("Couldn’t read that image. Choose another file.");
    }
  }

  return (
    <section
      className="workspace-settings"
      id="workspace"
      aria-labelledby="workspace-title"
    >
      <div className="tracker-heading">
        <div>
          <p className="results-kicker">YOUR WORKSPACE</p>
          <h2 id="workspace-title">Profile &amp; settings</h2>
        </div>
        <a className="hard-button button-lime" href="#job-tracker">
          VIEW TRACKER ↓
        </a>
      </div>
      <p>Personalize this browser and manage resumes from this page session.</p>
      <div className="workspace-grid">
        <form className="workspace-panel" onSubmit={save}>
          <h3>Profile appearance</h3>
          {draft.image && (
            <Image
              src={draft.image}
              alt="Profile preview"
              width={80}
              height={80}
              unoptimized
            />
          )}
          <label className="field-label" htmlFor="workspace-name">
            DISPLAY NAME
          </label>
          <input
            className="text-input"
            id="workspace-name"
            maxLength={60}
            value={draft.name}
            onChange={(event) =>
              setDraft({ ...draft, name: event.target.value })
            }
            placeholder="Your name"
          />
          <label className="field-label" htmlFor="workspace-theme">
            COLOR PALETTE
          </label>
          <select
            className="text-input"
            id="workspace-theme"
            value={draft.theme}
            onChange={(event) =>
              setDraft({
                ...draft,
                theme: event.target.value === "rose" ? "rose" : "classic",
              })
            }
          >
            <option value="classic">Classic lime</option>
            <option value="rose">Rose spotlight</option>
          </select>
          <label className="field-label" htmlFor="workspace-image">
            PROFILE IMAGE
          </label>
          <input
            id="workspace-image"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(event) => void imageSelected(event.target.files?.[0])}
          />
          {draft.image && (
            <button
              className="hard-button button-white"
              type="button"
              onClick={() => setDraft({ ...draft, image: null })}
            >
              REMOVE IMAGE
            </button>
          )}
          <div className="workspace-actions">
            <button className="hard-button button-lime" type="submit">
              SAVE CHANGES
            </button>
            <button
              className="hard-button button-white"
              type="button"
              onClick={() => {
                setDraft(defaultPreferences);
                setMessage(
                  "Defaults restored in draft. Save changes to keep them.",
                );
              }}
            >
              RESET DRAFT
            </button>
          </div>
        </form>
        <div className="workspace-panel">
          <h3>Resumes this session</h3>
          <p>Uploaded resumes are available here until you reload the page.</p>
          {resumes.length ? (
            <ul className="workspace-resumes">
              {resumes.map((resume) => (
                <li key={resume.id}>
                  <span>{resume.name}</span>
                  <div className="workspace-actions">
                    <button
                      type="button"
                      className="hard-button button-white"
                      onClick={() => onOpenResume(resume.id)}
                    >
                      OPEN
                    </button>
                    <button
                      type="button"
                      className="hard-button button-white"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          await onRemoveResume(resume.id);
                        } finally {
                          setBusy(false);
                        }
                      }}
                    >
                      DELETE
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p>No resumes in this session yet.</p>
          )}
          <button
            className="hard-button button-purple"
            type="button"
            onClick={onAddResume}
          >
            ADD RESUME ↑
          </button>
        </div>
      </div>
      {(message || notice) && <p role="status">{message || notice}</p>}
    </section>
  );
}
