import { z } from "zod";

const optionalNonEmpty = z.preprocess(
  (value) =>
    typeof value === "string" && value.trim() === "" ? undefined : value,
  z.string().min(1).optional(),
);

const envSchema = z.object({
  DATABASE_URL: z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? undefined : value,
    z.string().url().optional(),
  ),
  OPENAI_API_KEY: optionalNonEmpty,
  OPENAI_MODEL: z.string().default("gpt-4o-mini"),
  CRON_SECRET: optionalNonEmpty.pipe(z.string().min(24).optional()),
  ENCRYPTION_KEY: optionalNonEmpty,
  NEXT_PUBLIC_SITE_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_CONTACT_EMAIL: z.string().email().optional(),
  NEXT_PUBLIC_ANALYTICS_DOMAIN: z.string().optional(),
});

export const env = envSchema.parse(process.env);
