"use client";

import Link from "next/link";

export default function SiteFooter() {
  const value = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() ?? "";
  const contactEmail =
    value &&
    value.toLowerCase() !== "hello@example.com" &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
      ? value
      : null;

  return (
    <footer className="site-footer">
      <div className="site-footer-main">
        <Link className="brand footer-brand" href="/">
          &lt;/&gt; JOBIFY
        </Link>
        <span className="footer-tagline">YOUR SKILLS. YOUR NEXT MOVE.</span>
        <nav className="footer-links" aria-label="Legal and contact links">
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          {contactEmail ? (
            <a href={`mailto:${contactEmail}`}>Contact</a>
          ) : (
            <span>Contact details coming soon</span>
          )}
        </nav>
      </div>
      <div className="footer-attribution">
        Job listings:{" "}
        <a
          href="https://remotive.com/remote-jobs"
          target="_blank"
          rel="noreferrer"
        >
          Remotive
        </a>{" "}
        ·{" "}
        <a href="https://www.arbeitnow.com" target="_blank" rel="noreferrer">
          Arbeitnow
        </a>{" "}
        ·{" "}
        <a href="https://jobicy.com" target="_blank" rel="noreferrer">
          Jobicy
        </a>{" "}
        ·{" "}
        <a href="https://yubhub.co" target="_blank" rel="noreferrer">
          Data by YubHub
        </a>
      </div>
    </footer>
  );
}
