import type { Metadata } from "next";
import Link from "next/link";
import SiteFooter from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Page not found",
  description: "This page is not here. Return to Jobify to review your skills.",
};

export default function NotFound() {
  return (
    <main className="shell message-shell">
      <header className="topbar">
        <Link className="brand" href="/">
          &lt;/&gt; JOBIFY
        </Link>
      </header>
      <section className="message-panel not-found-panel">
        <p className="message-code">404</p>
        <h1>This page got lost.</h1>
        <p>
          So did your job search. Return to your skill review and start again.
        </p>
        <Link className="hard-button button-lime message-action" href="/">
          BACK TO HOME ↑
        </Link>
      </section>
      <SiteFooter />
    </main>
  );
}
