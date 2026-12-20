"use client";

import Link from "next/link";
import SiteFooter from "@/components/SiteFooter";

export default function ErrorPage({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <main className="shell message-shell">
      <header className="topbar">
        <Link className="brand" href="/">
          &lt;/&gt; JOBIFY
        </Link>
      </header>
      <section className="message-panel error-panel">
        <p className="message-code">TRY AGAIN</p>
        <h1>Something broke.</h1>
        <p>
          Your page did not finish loading. Try again, or return to your skill
          review.
        </p>
        <button
          className="hard-button button-lime message-action"
          type="button"
          onClick={() => retry()}
        >
          TRY AGAIN ↑
        </button>
        <Link className="message-home-link" href="/">
          Back to Jobify
        </Link>
      </section>
      <SiteFooter />
    </main>
  );
}
