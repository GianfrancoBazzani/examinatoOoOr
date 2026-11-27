-- Row Level Security on, with no policies (spec 10.3). The app connects as
-- the postgres role, which is not subject to it.
ALTER TABLE "exam" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "exam_version" ENABLE ROW LEVEL SECURITY;
