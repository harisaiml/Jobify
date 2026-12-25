import { relations } from "drizzle-orm";
import { jobSourceNames } from "@/lib/jobs/source-names";
import {
  boolean,
  index,
  integer,
  pgEnum,
  pgSchema,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

const privateSchema = pgSchema("private");

export const rateLimitWindows = privateSchema
  .table("rate_limit_windows", {
    key: varchar("key", { length: 64 }).primaryKey(),
    windowStartedAt: timestamp("window_started_at", {
      withTimezone: true,
    }).notNull(),
    requestCount: integer("request_count").notNull(),
  })
  .enableRLS();

export const resumeSkillSource = pgEnum("resume_skill_source", [
  "extracted",
  "user_added",
]);
export const jobSource = pgEnum("job_source", jobSourceNames);
export const workplaceType = pgEnum("workplace_type", [
  "remote",
  "hybrid",
  "onsite",
  "unknown",
]);
export const jobSkillImportance = pgEnum("job_skill_importance", [
  "required",
  "nice_to_have",
]);

export const resumes = pgTable("resumes", {
  id: uuid("id").defaultRandom().primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  encryptedPayload: text("encrypted_payload").notNull(),
  fileHash: varchar("file_hash", { length: 64 }).notNull(),
}).enableRLS();

export const skills = pgTable("skills", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  label: varchar("label", { length: 120 }).notNull(),
  category: varchar("category", { length: 60 }).default("unknown").notNull(),
  aliases: text("aliases").array().default([]).notNull(),
}).enableRLS();

export const resumeSkills = pgTable(
  "resume_skills",
  {
    resumeId: uuid("resume_id")
      .references(() => resumes.id, { onDelete: "cascade" })
      .notNull(),
    skillId: uuid("skill_id")
      .references(() => skills.id, { onDelete: "cascade" })
      .notNull(),
    source: resumeSkillSource("source").default("extracted").notNull(),
  },
  (table) => [primaryKey({ columns: [table.resumeId, table.skillId] })],
).enableRLS();

export const jobs = pgTable(
  "jobs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    source: jobSource("source").notNull(),
    sourceId: varchar("source_id", { length: 240 }).notNull(),
    title: varchar("title", { length: 300 }).notNull(),
    company: varchar("company", { length: 240 }).notNull(),
    location: varchar("location", { length: 240 }).notNull(),
    isRemote: boolean("is_remote").default(false).notNull(),
    workplaceType: workplaceType("workplace_type").default("unknown").notNull(),
    salary: varchar("salary", { length: 240 }),
    description: text("description").notNull(),
    applyUrl: text("apply_url").notNull(),
    sourceUrl: text("source_url").notNull(),
    postedAt: timestamp("posted_at", { withTimezone: true }),
    contentHash: varchar("content_hash", { length: 64 }).notNull(),
    tags: text("tags").array().default([]).notNull(),
    active: boolean("active").default(true).notNull(),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    skillsExtractedAt: timestamp("skills_extracted_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("jobs_source_source_id_unique").on(
      table.source,
      table.sourceId,
    ),
    index("jobs_active_remote_posted_idx").on(
      table.active,
      table.isRemote,
      table.postedAt,
    ),
    index("jobs_skills_pending_idx").on(
      table.skillsExtractedAt,
      table.lastSeenAt,
    ),
  ],
).enableRLS();

export const jobSkills = pgTable(
  "job_skills",
  {
    jobId: uuid("job_id")
      .references(() => jobs.id, { onDelete: "cascade" })
      .notNull(),
    skillId: uuid("skill_id")
      .references(() => skills.id, { onDelete: "cascade" })
      .notNull(),
    importance: jobSkillImportance("importance").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.jobId, table.skillId] }),
    index("job_skills_skill_id_idx").on(table.skillId),
  ],
).enableRLS();

export const resumesRelations = relations(resumes, ({ many }) => ({
  skills: many(resumeSkills),
}));
export const skillsRelations = relations(skills, ({ many }) => ({
  resumes: many(resumeSkills),
  jobs: many(jobSkills),
}));
export const jobsRelations = relations(jobs, ({ many }) => ({
  skills: many(jobSkills),
}));
