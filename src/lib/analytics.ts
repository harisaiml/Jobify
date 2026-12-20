"use client";

export type AnalyticsEvent =
  | "resume_uploaded"
  | "skills_confirmed"
  | "results_viewed"
  | "apply_clicked"
  | "resume_deleted";

declare global {
  interface Window {
    plausible?: (event: AnalyticsEvent) => void;
  }
}

export function trackEvent(event: AnalyticsEvent): void {
  if (typeof window !== "undefined") window.plausible?.(event);
}
