import { z } from "zod";

const savedSearchSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(60),
  skills: z.array(z.string().trim().min(1).max(80)).min(1).max(100),
  remoteOnly: z.boolean(),
  minScore: z.number().int().min(0).max(90),
});

const savedSearchesSchema = z.array(savedSearchSchema).max(10);

export type SavedSearch = z.infer<typeof savedSearchSchema>;

const storageKey = "jobify.saved-searches.v1";
const changeEvent = "jobify-saved-searches-changed";

export function readSavedSearches(raw: string): SavedSearch[] {
  try {
    const parsed = savedSearchesSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

export function getSavedSearchSnapshot(): string {
  try {
    return window.localStorage.getItem(storageKey) ?? "[]";
  } catch {
    return "[]";
  }
}

export function subscribeToSavedSearches(listener: () => void): () => void {
  window.addEventListener("storage", listener);
  window.addEventListener(changeEvent, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(changeEvent, listener);
  };
}

export function writeSavedSearches(searches: SavedSearch[]): void {
  const checked = savedSearchesSchema.parse(searches);
  window.localStorage.setItem(storageKey, JSON.stringify(checked));
  window.dispatchEvent(new Event(changeEvent));
}
