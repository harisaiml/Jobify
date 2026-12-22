import type { Metadata } from "next";
import { Archivo_Black, Space_Mono } from "next/font/google";
import { env } from "@/lib/env";
import AnalyticsScript from "@/components/AnalyticsScript";
import "./globals.css";

const archivo = Archivo_Black({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "400",
});
const spaceMono = Space_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(env.NEXT_PUBLIC_SITE_URL),
  title: {
    default: "Jobify | Find work that fits",
    template: "%s | Jobify",
  },
  description:
    "Turn the skills in your resume into a clear view of remote, hybrid, and on-site roles, plus skills to build next.",
  applicationName: "Jobify",
  openGraph: {
    type: "website",
    siteName: "Jobify",
    title: "Jobify | Find work that fits",
    description:
      "See remote, hybrid, and on-site roles that fit your skills and the skills you could build next.",
    url: "/",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Jobify: find work that fits your skills",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/opengraph-image"],
  },
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/icon.png", type: "image/png", sizes: "192x192" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${archivo.variable} ${spaceMono.variable}`}>
      <body>
        <AnalyticsScript />
        {children}
      </body>
    </html>
  );
}
