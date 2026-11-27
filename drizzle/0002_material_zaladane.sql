CREATE TABLE "exam" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"status" text NOT NULL,
	"current_version" integer NOT NULL,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "exam_slug_unique" UNIQUE("slug"),
	CONSTRAINT "exam_status_check" CHECK ("exam"."status" in ('draft', 'published', 'archived'))
);
--> statement-breakpoint
CREATE TABLE "exam_version" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"exam_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"language" text NOT NULL,
	"time_limit_seconds" integer,
	"pass_mark_percent" integer NOT NULL,
	"max_attempts" integer,
	"question_count" integer NOT NULL,
	"total_points" integer NOT NULL,
	"question_index" jsonb NOT NULL,
	"document" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "exam_version_exam_id_version_unique" UNIQUE("exam_id","version")
);
--> statement-breakpoint
ALTER TABLE "exam_version" ADD CONSTRAINT "exam_version_exam_id_exam_id_fk" FOREIGN KEY ("exam_id") REFERENCES "public"."exam"("id") ON DELETE cascade ON UPDATE no action;