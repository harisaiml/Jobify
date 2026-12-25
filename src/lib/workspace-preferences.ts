import { z } from "zod";

export const workspacePreferencesSchema = z.object({
  name: z.string().trim().max(60),
  theme: z.enum(["classic", "rose"]),
  image: z
    .string()
    .max(350_000)
    .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/)
    .nullable(),
});
export type WorkspacePreferences = z.infer<typeof workspacePreferencesSchema>;
export const defaultPreferences: WorkspacePreferences = {
  name: "",
  theme: "classic",
  image: null,
};
const key = "jobify.workspace-preferences.v1";
const eventName = "jobify-workspace-preferences-changed";

export function readPreferences(raw: string): WorkspacePreferences {
  try {
    const parsed = workspacePreferencesSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : defaultPreferences;
  } catch {
    return defaultPreferences;
  }
}
export function preferenceSnapshot(): string {
  try {
    return window.localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}
export function subscribeToPreferences(listener: () => void): () => void {
  window.addEventListener("storage", listener);
  window.addEventListener(eventName, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(eventName, listener);
  };
}
export function writePreferences(value: WorkspacePreferences): void {
  window.localStorage.setItem(
    key,
    JSON.stringify(workspacePreferencesSchema.parse(value)),
  );
  window.dispatchEvent(new Event(eventName));
}
