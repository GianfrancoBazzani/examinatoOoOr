CREATE TABLE "attempt" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"exam_id" uuid NOT NULL,
	"exam_version_id" uuid NOT NULL,
	"attempt_number" integer NOT NULL,
	"status" text DEFAULT 'in_progress' NOT NULL,
	"answers" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"flags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deadline_at" timestamp with time zone,
	"finished_at" timestamp with time zone,
	"duration_seconds" integer,
	"score_points" integer,
	"max_points" integer,
	"correct_count" integer,
	"answered_count" integer,
	"passed" boolean,
	CONSTRAINT "attempt_user_exam_number_unique" UNIQUE("user_id","exam_id","attempt_number"),
	CONSTRAINT "attempt_status_check" CHECK ("attempt"."status" in ('in_progress', 'submitted', 'timed_out')),
	CONSTRAINT "attempt_finished_complete_check" CHECK ("attempt"."status" = 'in_progress' or (
        "attempt"."finished_at" is not null
        and "attempt"."duration_seconds" is not null
        and "attempt"."score_points" is not null
        and "attempt"."max_points" is not null
        and "attempt"."correct_count" is not null
        and "attempt"."answered_count" is not null
        and "attempt"."passed" is not null
      ))
);
--> statement-breakpoint
ALTER TABLE "attempt" ADD CONSTRAINT "attempt_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempt" ADD CONSTRAINT "attempt_exam_id_exam_id_fk" FOREIGN KEY ("exam_id") REFERENCES "public"."exam"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempt" ADD CONSTRAINT "attempt_exam_version_id_exam_version_id_fk" FOREIGN KEY ("exam_version_id") REFERENCES "public"."exam_version"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "attempt_one_in_progress" ON "attempt" USING btree ("user_id","exam_id") WHERE "attempt"."status" = 'in_progress';--> statement-breakpoint
CREATE INDEX "attempt_exam_user_idx" ON "attempt" USING btree ("exam_id","user_id");