-- Row Level Security on, with no policies (spec 10.3). The app connects as
-- the postgres role, which is not subject to it.
ALTER TABLE "leaderboard_entry" ENABLE ROW LEVEL SECURITY;
