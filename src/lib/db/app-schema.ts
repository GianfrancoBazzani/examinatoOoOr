import { sql } from "drizzle-orm";
import {
  check,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import type { ExamDocument, QuestionIndex } from "../exam/schema";
import type { ExamStatus } from "../exam/status";

// The tables of the app (spec 10.2 and 10.3). Postgres makes each uuid and
// each default time.

export const exam = pgTable(
  "exam",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    slug: text("slug").notNull().unique(),
    status: text("status").$type<ExamStatus>().notNull(),
    currentVersion: integer("current_version").notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check(
      "exam_status_check",
      sql`${table.status} in ('draft', 'published', 'archived')`,
    ),
  ],
);

// One row for each version. A row never changes.
export const examVersion = pgTable(
  "exam_version",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    examId: uuid("exam_id")
      .notNull()
      .references(() => exam.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    // Copies of fields of the document, thus a page does not read `document`.
    title: text("title").notNull(),
    description: text("description"),
    language: text("language").notNull(),
    timeLimitSeconds: integer("time_limit_seconds"),
    passMarkPercent: integer("pass_mark_percent").notNull(),
    maxAttempts: integer("max_attempts"),
    questionCount: integer("question_count").notNull(),
    totalPoints: integer("total_points").notNull(),
    questionIndex: jsonb("question_index").$type<QuestionIndex>().notNull(),
    document: jsonb("document").$type<ExamDocument>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [unique("exam_version_exam_id_version_unique").on(table.examId, table.version)],
);
