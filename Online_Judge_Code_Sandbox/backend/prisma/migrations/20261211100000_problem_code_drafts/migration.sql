CREATE TABLE IF NOT EXISTS "ProblemCodeDrafts" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "problemId" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "scopeKey" TEXT NOT NULL DEFAULT 'practice',
    "sourceCode" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProblemCodeDrafts_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ProblemCodeDrafts_userId_problemId_language_scopeKey_key"
ON "ProblemCodeDrafts"("userId", "problemId", "language", "scopeKey");

CREATE INDEX IF NOT EXISTS "ProblemCodeDrafts_problemId_updatedAt_idx"
ON "ProblemCodeDrafts"("problemId", "updatedAt");

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProblemCodeDrafts_userId_fkey') THEN
        ALTER TABLE "ProblemCodeDrafts"
        ADD CONSTRAINT "ProblemCodeDrafts_userId_fkey"
        FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProblemCodeDrafts_problemId_fkey') THEN
        ALTER TABLE "ProblemCodeDrafts"
        ADD CONSTRAINT "ProblemCodeDrafts_problemId_fkey"
        FOREIGN KEY ("problemId") REFERENCES "Problem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
