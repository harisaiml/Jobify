import type { NextConfig } from "next";

const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() ?? "";
if (
  process.env.NODE_ENV === "production" &&
  (!contactEmail ||
    contactEmail.toLowerCase() === "hello@example.com" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail))
) {
  console.warn(
    "[launch readiness] Set a real NEXT_PUBLIC_CONTACT_EMAIL before public deployment.",
  );
}
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "";
if (
  process.env.NODE_ENV === "production" &&
  (!siteUrl || /localhost|127\.0\.0\.1/i.test(siteUrl))
) {
  console.warn(
    "[launch readiness] Set NEXT_PUBLIC_SITE_URL to the public site address before deployment.",
  );
}
if (
  process.env.NODE_ENV === "production" &&
  !process.env.NEXT_PUBLIC_ANALYTICS_DOMAIN?.trim()
) {
  console.warn(
    "[launch readiness] Set NEXT_PUBLIC_ANALYTICS_DOMAIN to enable cookieless event counts before launch.",
  );
}

const nextConfig: NextConfig = {
  /* config options here */
  serverExternalPackages: ["pdf-parse", "@napi-rs/canvas"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
