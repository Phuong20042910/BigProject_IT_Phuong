CREATE TYPE "VisibilityRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

CREATE TABLE "ProblemVisibilityRequest" (
    "id" TEXT NOT NULL,
    "problemId" TEXT NOT NULL,
    "tenantId" TEXT,
    "requesterId" TEXT NOT NULL,
    "reviewerId" TEXT,
    "status" "VisibilityRequestStatus" NOT NULL DEFAULT 'PENDING',
    "requestComment" TEXT NOT NULL,
    "reviewComment" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ProblemVisibilityRequest_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ProblemVisibilityRequest_tenantId_status_createdAt_idx"
ON "ProblemVisibilityRequest"("tenantId", "status", "createdAt");

CREATE INDEX "ProblemVisibilityRequest_problemId_status_idx"
ON "ProblemVisibilityRequest"("problemId", "status");

CREATE UNIQUE INDEX "ProblemVisibilityRequest_one_pending_per_problem_idx"
ON "ProblemVisibilityRequest"("problemId")
WHERE "status" = 'PENDING';

ALTER TABLE "ProblemVisibilityRequest"
ADD CONSTRAINT "ProblemVisibilityRequest_problemId_fkey"
FOREIGN KEY ("problemId") REFERENCES "Problem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ProblemVisibilityRequest"
ADD CONSTRAINT "ProblemVisibilityRequest_tenantId_fkey"
FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "ProblemVisibilityRequest"
ADD CONSTRAINT "ProblemVisibilityRequest_requesterId_fkey"
FOREIGN KEY ("requesterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ProblemVisibilityRequest"
ADD CONSTRAINT "ProblemVisibilityRequest_reviewerId_fkey"
FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
