import type { Metadata } from "next";
import ResumeUploadFlow from "@/components/ResumeUploadFlow";

export const metadata: Metadata = {
  title: "Find Work That Fits Your Skills",
  description:
    "Review the skills in your resume and find remote, hybrid, and on-site roles that fit.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Find Work That Fits Your Skills | Jobify",
    description:
      "Review the skills in your resume and find remote, hybrid, and on-site roles that fit.",
    url: "/",
  },
};

export default function Home() {
  return <ResumeUploadFlow />;
}
