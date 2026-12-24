"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import type { FormEvent } from "react";
import {
  getSavedSearchSnapshot,
  readSavedSearches,
  subscribeToSavedSearches,
  writeSavedSearches,
} from "@/lib/saved-searches";
import type { SavedSearch } from "@/lib/saved-searches";

const emptySnapshot = () => "[]";

function useSavedSearches() {
  const snapshot = useSyncExternalStore(
    subscribeToSavedSearches,
    getSavedSearchSnapshot,
    emptySnapshot,
  );
  return useMemo(() => readSavedSearches(snapshot), [snapshot]);
}

export function SavedSearches({
  onOpen,
}: {
  onOpen: (search: SavedSearch) => void;
}) {
  const searches = useSavedSearches();
  const [message, setMessage] = useState("");

  function remove(id: string) {
    try {
      writeSavedSearches(
        getCurrentSearches().filter((search) => search.id !== id),
      );
      setMessage("Search removed from this device.");
    } catch {
      setMessage("Couldn’t remove this search. Check browser storage settings.");
    }
  }

  if (!searches.length && !message) return null;

  return (
    <section className="saved-searches" aria-labelledby="saved-searches-title">
      <h2 id="saved-searches-title">Saved searches</h2>
      <p>Open a search saved on this device to find current roles.</p>
      <ul>
        {searches.map((search) => (
          <li key={search.id}>
            <div>
              <strong>{search.name}</strong>
              <p>
                {search.remoteOnly ? "Remote only" : "All work modes"} ·{" "}
                {search.minScore}% minimum · {search.skills.length} skills
              </p>
            </div>
            <div className="saved-search-actions">
              <button
                className="hard-button button-lime"
                type="button"
                onClick={() => onOpen(search)}
              >
                OPEN SEARCH ↑
              </button>
              <button
                className="hard-button button-white"
                type="button"
                onClick={() => remove(search.id)}
                aria-label={`Remove saved search ${search.name}`}
              >
                REMOVE
              </button>
            </div>
          </li>
        ))}
      </ul>
      {message && <p role="status">{message}</p>}
    </section>
  );
}

export function SaveSearch({
  skills,
  remoteOnly,
  minScore,
}: {
  skills: string[];
  remoteOnly: boolean;
  minScore: number;
}) {
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setMessage("Enter a name for this search.");
      return;
    }
    try {
      const searches = getCurrentSearches();
      if (searches.length >= 10) {
        setMessage("You can save up to 10 searches. Remove one to save another.");
        return;
      }
      writeSavedSearches([
        ...searches,
        { id: crypto.randomUUID(), name: trimmedName, skills, remoteOnly, minScore },
      ]);
      setName("");
      setMessage("Search saved on this device.");
    } catch {
      setMessage("Couldn’t save this search. Check browser storage settings.");
    }
  }

  return (
    <form className="save-search-form" onSubmit={save}>
      <label className="field-label" htmlFor="saved-search-name">
        SAVE THIS SEARCH
      </label>
      <input
        className="text-input"
        id="saved-search-name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={60}
        placeholder="Name this search"
      />
      <button className="hard-button button-white" type="submit">
        SAVE SEARCH ↑
      </button>
      <p>Stores skills and filters on this device. Avoid shared devices.</p>
      {message && <p role="status">{message}</p>}
    </form>
  );
}

function getCurrentSearches() {
  return readSavedSearches(getSavedSearchSnapshot());
}
