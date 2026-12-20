CREATE SCHEMA IF NOT EXISTS "private";
--> statement-breakpoint
REVOKE ALL ON SCHEMA "private" FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
CREATE TABLE "private"."rate_limit_windows" (
	"key" varchar(64) PRIMARY KEY NOT NULL,
	"window_started_at" timestamp with time zone NOT NULL,
	"request_count" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "private"."rate_limit_windows" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
REVOKE ALL ON TABLE "private"."rate_limit_windows" FROM PUBLIC, anon, authenticated, service_role;
