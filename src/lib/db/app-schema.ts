import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { ExamDocument, QuestionIndex } from "../exam/schema";
import type { ExamStatus } from "../exam/status";
import { user } from "./auth-schema";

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

export type AttemptStatus = "in_progress" | "submitted" | "timed_out";

// One row for each attempt. The columns from `finishedAt` to `passed` are null
// while the attempt is `in_progress`, and not null for a finished attempt.
export const attempt = pgTable(
  "attempt",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    examId: uuid("exam_id")
      .notNull()
      .references(() => exam.id, { onDelete: "cascade" }),
    // NO ACTION: the deletion of an exam removes its versions and its attempts
    // in one statement, and no other statement deletes a version with attempts.
    examVersionId: uuid("exam_version_id")
      .notNull()
      .references(() => examVersion.id, { onDelete: "no action" }),
    attemptNumber: integer("attempt_number").notNull(),
    status: text("status").$type<AttemptStatus>().default("in_progress").notNull(),
    // The id of a question gives the list of the selected option ids.
    answers: jsonb("answers")
      .$type<Record<string, string[]>>()
      .default(sql`'{}'::jsonb`)
      .notNull(),
    // The ids of the flagged questions.
    flags: jsonb("flags").$type<string[]>().default(sql`'[]'::jsonb`).notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    // Null for an exam with no time limit.
    deadlineAt: timestamp("deadline_at", { withTimezone: true }),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    durationSeconds: integer("duration_seconds"),
    scorePoints: integer("score_points"),
    maxPoints: integer("max_points"),
    correctCount: integer("correct_count"),
    answeredCount: integer("answered_count"),
    passed: boolean("passed"),
  },
  (table) => [
    check(
      "attempt_status_check",
      sql`${table.status} in ('in_progress', 'submitted', 'timed_out')`,
    ),
    check(
      "attempt_finished_complete_check",
      sql`${table.status} = 'in_progress' or (
        ${table.finishedAt} is not null
        and ${table.durationSeconds} is not null
        and ${table.scorePoints} is not null
        and ${table.maxPoints} is not null
        and ${table.correctCount} is not null
        and ${table.answeredCount} is not null
        and ${table.passed} is not null
      )`,
    ),
    unique("attempt_user_exam_number_unique").on(
      table.userId,
      table.examId,
      table.attemptNumber,
    ),
    // One attempt in progress for each student and exam (spec 10.3).
    uniqueIndex("attempt_one_in_progress")
      .on(table.userId, table.examId)
      .where(sql`${table.status} = 'in_progress'`),
    // For the leaderboard.
    index("attempt_exam_user_idx").on(table.examId, table.userId),
  ],
);

// One row for each student who shows their best attempt of an exam (spec
// 17.1). The default is no row: only the switch of the student makes one.
export const leaderboardEntry = pgTable(
  "leaderboard_entry",
  {
    examId: uuid("exam_id")
      .notNull()
      .references(() => exam.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ name: "leaderboard_entry_exam_id_user_id_pk", columns: [table.examId, table.userId] }),
  ],
);
