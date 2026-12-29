-- CreateEnum
CREATE TYPE "SnapshotKind" AS ENUM ('FROZEN', 'FINAL');

-- AlterEnum
ALTER TYPE "ContestStatus" ADD VALUE 'FINALIZED';

-- AlterTable
ALTER TABLE "Contests" ADD COLUMN     "finalizedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "ContestParticipants" ADD COLUMN     "startedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "ContestSnapshots" (
    "id" TEXT NOT NULL,
    "contestId" TEXT NOT NULL,
    "kind" "SnapshotKind" NOT NULL,
    "rows" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContestSnapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubmissionJudgments" (
    "id" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "attempt" INTEGER NOT NULL,
    "verdict" TEXT NOT NULL,
    "score" INTEGER,
    "subtaskScores" JSONB,
    "timeMs" INTEGER,
    "memoryKb" INTEGER,
    "judgedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SubmissionJudgments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ContestSnapshots_contestId_kind_key" ON "ContestSnapshots"("contestId", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "SubmissionJudgments_submissionId_attempt_key" ON "SubmissionJudgments"("submissionId", "attempt");

-- AddForeignKey
ALTER TABLE "ContestSnapshots" ADD CONSTRAINT "ContestSnapshots_contestId_fkey" FOREIGN KEY ("contestId") REFERENCES "Contests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubmissionJudgments" ADD CONSTRAINT "SubmissionJudgments_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "Submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
