import Link from "next/link";
import type { ReactNode } from "react";
import SiteFooter from "@/components/SiteFooter";

export default function PolicyShell({ children }: { children: ReactNode }) {
  return (
    <main className="shell policy-shell">
      <header className="topbar">
        <Link className="brand" href="/">
          &lt;/&gt; JOBIFY
        </Link>
        <Link className="back-home" href="/">
          Back to skill review
        </Link>
      </header>
      <article className="policy-content">{children}</article>
      <SiteFooter />
    </main>
  );
}
