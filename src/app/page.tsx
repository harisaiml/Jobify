import type { Metadata } from "next";
import ResumeUploadFlow from "@/components/ResumeUploadFlow";

export const metadata: Metadata = {
  title: "Find Remote Work That Fits Your Skills",
  description:
    "Review the skills in your resume and see remote roles that fit.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Find Remote Work That Fits Your Skills | Jobify",
    description:
      "Review the skills in your resume and see remote roles that fit.",
    url: "/",
  },
};

export default function Home() {
  return <ResumeUploadFlow />;
}
