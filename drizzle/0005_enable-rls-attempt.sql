-- Row Level Security on, with no policies (spec 10.3). The app connects as
-- the postgres role, which is not subject to it.
ALTER TABLE "attempt" ENABLE ROW LEVEL SECURITY;
