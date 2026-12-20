CREATE TYPE "public"."job_skill_importance" AS ENUM('required', 'nice_to_have');--> statement-breakpoint
CREATE TYPE "public"."job_source" AS ENUM('remotive', 'arbeitnow');--> statement-breakpoint
CREATE TABLE "job_skills" (
	"job_id" uuid NOT NULL,
	"skill_id" uuid NOT NULL,
	"importance" "job_skill_importance" NOT NULL,
	CONSTRAINT "job_skills_job_id_skill_id_pk" PRIMARY KEY("job_id","skill_id")
);
--> statement-breakpoint
ALTER TABLE "job_skills" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source" "job_source" NOT NULL,
	"source_id" varchar(240) NOT NULL,
	"title" varchar(300) NOT NULL,
	"company" varchar(240) NOT NULL,
	"location" varchar(240) NOT NULL,
	"is_remote" boolean DEFAULT false NOT NULL,
	"salary" varchar(240),
	"description" text NOT NULL,
	"apply_url" text NOT NULL,
	"source_url" text NOT NULL,
	"posted_at" timestamp with time zone,
	"content_hash" varchar(64) NOT NULL,
	"tags" text[] DEFAULT '{}' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"skills_extracted_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "jobs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "job_skills" ADD CONSTRAINT "job_skills_job_id_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."jobs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_skills" ADD CONSTRAINT "job_skills_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "job_skills_skill_id_idx" ON "job_skills" USING btree ("skill_id");--> statement-breakpoint
CREATE UNIQUE INDEX "jobs_source_source_id_unique" ON "jobs" USING btree ("source","source_id");--> statement-breakpoint
CREATE INDEX "jobs_active_remote_posted_idx" ON "jobs" USING btree ("active","is_remote","posted_at");--> statement-breakpoint
CREATE INDEX "jobs_skills_pending_idx" ON "jobs" USING btree ("skills_extracted_at","last_seen_at");
--> statement-breakpoint
REVOKE ALL PRIVILEGES ON TABLE public.jobs, public.job_skills FROM anon, authenticated;
