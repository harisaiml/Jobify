import type { Metadata } from "next";
import PolicyShell from "@/components/PolicyShell";
import { getPublicContactEmail } from "@/lib/public-contact";

export const metadata: Metadata = {
  title: "Terms",
  description:
    "Terms for using Jobify’s resume skill review and remote job search.",
  alternates: { canonical: "/terms" },
  openGraph: {
    title: "Terms | Jobify",
    description:
      "Terms for using Jobify’s resume skill review and remote job search.",
    url: "/terms",
  },
};

export default function TermsPage() {
  const contactEmail = getPublicContactEmail();
  return (
    <PolicyShell>
      <p className="policy-kicker">USING JOBIFY</p>
      <h1>Terms</h1>
      <p className="policy-updated">Last updated: December 19, 2026</p>
      <p>Jobify is operated by Harris.A, based in Pakistan.</p>

      <h2>Use the service responsibly</h2>
      <p>
        Use Jobify only with resume material you have the right to share. Do not
        use it to upload someone else’s private information without permission
        or to disrupt the service.
      </p>

      <h2>Review the results</h2>
      <p>
        Skill extraction and job matching are automated and may be incomplete or
        inaccurate. Job listings can change or close. Check each role and its
        requirements with the source before making a decision.
      </p>

      <h2>Job listings</h2>
      <p>
        Listings are supplied by third-party job sources. Those sources retain
        ownership of their listing content and control their application
        processes. Jobify does not apply to roles on your behalf and does not
        promise an interview, job offer, or particular search result.
      </p>

      <h2>Availability</h2>
      <p>
        Jobify may change or pause features as the service develops. Use the
        service at your own discretion and keep a separate copy of anything you
        need.
      </p>

      <h2>Contact</h2>
      {contactEmail ? (
        <p>
          Questions about these terms? Email{" "}
          <a href={`mailto:${contactEmail}`}>{contactEmail}</a>.
        </p>
      ) : (
        <p>A public contact address must be configured before launch.</p>
      )}
    </PolicyShell>
  );
}
