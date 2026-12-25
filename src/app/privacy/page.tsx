import type { Metadata } from "next";
import PolicyShell from "@/components/PolicyShell";
import { getPublicContactEmail } from "@/lib/public-contact";

export const metadata: Metadata = {
  title: "Privacy",
  description:
    "What Jobify collects from a resume, how long it is kept, and how to delete it.",
  alternates: { canonical: "/privacy" },
  openGraph: {
    title: "Privacy | Jobify",
    description: "How Jobify handles resume and skill data.",
    url: "/privacy",
  },
};

export default function PrivacyPage() {
  const contactEmail = getPublicContactEmail();
  return (
    <PolicyShell>
      <p className="policy-kicker">YOUR DATA, CLEARLY EXPLAINED</p>
      <h1>Privacy</h1>
      <p className="policy-updated">Last updated: December 25, 2026</p>
      <p>Jobify is operated by Harris.A, based in Pakistan.</p>
      <p>
        Jobify turns resume details into a skill list and, when you choose,
        compares that list with job listings across available work modes. This
        page describes the information used for those steps.
      </p>

      <h2>What you share</h2>
      <p>
        If you upload a file or paste resume text, Jobify processes that content
        and saves the resume text and extracted profile in encrypted form. The
        profile can include your name, headline, skills, and short evidence for
        each skill.
      </p>

      <h2>How skill extraction works</h2>
      <p>
        Before automated skill extraction, Jobify removes detected email
        addresses, phone numbers, and street addresses. The remaining resume
        text is sent securely to service providers that perform the extraction.
        Automated detection can miss personal details, so review what you share
        before uploading.
      </p>

      <h2>Storage and deletion</h2>
      <p>
        Saved resume content is encrypted at rest and expires after 30 days.
        Expired records are removed by the scheduled cleanup. Use “Delete
        resume” in the skill review to immediately remove the saved resume and
        its linked skills. Jobify does not provide accounts or keep a separate
        copy after deletion.
      </p>

      <h2>Job search and analytics</h2>
      <p>
        If you save a search or bookmark a role, your browser stores the saved
        skills and filters or the listing details and application status on this
        device. You can remove saved searches and roles in Jobify. Other people
        using the same browser may be able to see them.
      </p>
      <p>
        When you search, Jobify sends only the skills you reviewed to its server
        to compare them with job listings. If cookieless site analytics are
        enabled, Jobify records broad actions such as a resume upload or results
        view. Analytics events do not include resume text, contact details, or
        skill names.
      </p>

      <h2>Contact</h2>
      {contactEmail ? (
        <p>
          For a privacy question, email{" "}
          <a href={`mailto:${contactEmail}`}>{contactEmail}</a>.
        </p>
      ) : (
        <p>A public contact address must be configured before launch.</p>
      )}
    </PolicyShell>
  );
}
