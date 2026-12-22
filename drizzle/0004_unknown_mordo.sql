CREATE TYPE "public"."workplace_type" AS ENUM('remote', 'hybrid', 'onsite', 'unknown');--> statement-breakpoint
ALTER TABLE "jobs" ADD COLUMN "workplace_type" "workplace_type" DEFAULT 'unknown' NOT NULL;
--> statement-breakpoint
UPDATE "jobs" SET "workplace_type" = 'remote' WHERE "is_remote" = true;
