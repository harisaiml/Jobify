CREATE TYPE "public"."resume_skill_source" AS ENUM('extracted', 'user_added');--> statement-breakpoint
CREATE TABLE "resume_skills" (
	"resume_id" uuid NOT NULL,
	"skill_id" uuid NOT NULL,
	"source" "resume_skill_source" DEFAULT 'extracted' NOT NULL,
	CONSTRAINT "resume_skills_resume_id_skill_id_pk" PRIMARY KEY("resume_id","skill_id")
);
--> statement-breakpoint
CREATE TABLE "resumes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"encrypted_payload" text NOT NULL,
	"file_hash" varchar(64) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "skills" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(120) NOT NULL,
	"label" varchar(120) NOT NULL,
	"category" varchar(60) DEFAULT 'unknown' NOT NULL,
	"aliases" text[] DEFAULT '{}' NOT NULL,
	CONSTRAINT "skills_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "resume_skills" ADD CONSTRAINT "resume_skills_resume_id_resumes_id_fk" FOREIGN KEY ("resume_id") REFERENCES "public"."resumes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resume_skills" ADD CONSTRAINT "resume_skills_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "public"."resumes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "public"."skills" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "public"."resume_skills" ENABLE ROW LEVEL SECURITY;
