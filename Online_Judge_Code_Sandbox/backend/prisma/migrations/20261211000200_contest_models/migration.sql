-- CreateEnum
CREATE TYPE "ContestPhase" AS ENUM ('DRAFT', 'SCHEDULED', 'RUNNING', 'FROZEN', 'ENDED', 'SYSTEM_REJUDGE', 'FINALIZED');

-- CreateEnum
CREATE TYPE "SnapshotKind" AS ENUM ('FROZEN', 'FINAL');

-- CreateEnum
CREATE TYPE "BackgroundStatus" AS ENUM ('QUEUED', 'RUNNING', 'COMPLETED', 'PARTIAL_FAILED', 'FAILED');

-- CreateEnum
CREATE TYPE "ProctorEventKind" AS ENUM ('TAB_SWITCH', 'WINDOW_BLUR', 'LARGE_PASTE', 'FULLSCREEN_EXIT');

-- CreateEnum
CREATE TYPE "ProctorActionKind" AS ENUM ('WARN', 'WATCH', 'DISQUALIFY');

-- CreateEnum
CREATE TYPE "MatchDecision" AS ENUM ('UNREVIEWED', 'FLAGGED', 'DISMISSED');

-- CreateTable
CREATE TABLE "Contest" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "freezeMinutes" INTEGER NOT NULL DEFAULT 0,
    "wrongPenaltyMinutes" INTEGER NOT NULL DEFAULT 20,
    "scoringType" "ScoringType" NOT NULL,
    "status" "ContestPhase" NOT NULL DEFAULT 'DRAFT',
    "proctoring" BOOLEAN NOT NULL DEFAULT false,
    "codePlayback" BOOLEAN NOT NULL DEFAULT false,
    "finalizedAt" TIMESTAMP(3),

    CONSTRAINT "Contest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContestProblem" (
    "contestId" TEXT NOT NULL,
    "problemId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "maxScore" INTEGER,

    CONSTRAINT "ContestProblem_pkey" PRIMARY KEY ("contestId","problemId")
);

-- CreateTable
CREATE TABLE "ContestParticipant" (
    "contestId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "registeredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "startedAt" TIMESTAMP(3),
    "disqualifiedAt" TIMESTAMP(3),

    CONSTRAINT "ContestParticipant_pkey" PRIMARY KEY ("contestId","userId")
);

-- CreateTable
CREATE TABLE "Submission" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "problemId" TEXT NOT NULL,
    "contestId" TEXT,
    "language" TEXT NOT NULL,
    "sourceCode" TEXT NOT NULL,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Submission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubmissionJudgment" (
    "id" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "revisionId" TEXT,
    "attempt" INTEGER NOT NULL,
    "verdict" TEXT NOT NULL,
    "score" INTEGER,
    "subtaskScores" JSONB,
    "timeMs" INTEGER,
    "memoryKb" INTEGER,
    "judgedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SubmissionJudgment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContestScore" (
    "contestId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "solvedCount" INTEGER NOT NULL DEFAULT 0,
    "penaltyMinutes" INTEGER NOT NULL DEFAULT 0,
    "totalScore" INTEGER NOT NULL DEFAULT 0,
    "problemResults" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContestScore_pkey" PRIMARY KEY ("contestId","userId")
);

-- CreateTable
CREATE TABLE "ContestSnapshot" (
    "id" TEXT NOT NULL,
    "contestId" TEXT NOT NULL,
    "kind" "SnapshotKind" NOT NULL,
    "rows" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContestSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProblemTestRevision" (
    "id" TEXT NOT NULL,
    "problemId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "manifest" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProblemTestRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RejudgeBatch" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "contestId" TEXT,
    "problemId" TEXT,
    "createdById" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "status" "BackgroundStatus" NOT NULL DEFAULT 'QUEUED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),

    CONSTRAINT "RejudgeBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RejudgeItem" (
    "batchId" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "revisionId" TEXT NOT NULL,
    "status" "BackgroundStatus" NOT NULL DEFAULT 'QUEUED',
    "error" TEXT,

    CONSTRAINT "RejudgeItem_pkey" PRIMARY KEY ("batchId","submissionId")
);

-- CreateTable
CREATE TABLE "ProctorEvent" (
    "id" TEXT NOT NULL,
    "contestId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "clientEventId" TEXT NOT NULL,
    "kind" "ProctorEventKind" NOT NULL,
    "happenedAt" TIMESTAMP(3) NOT NULL,
    "metadata" JSONB,

    CONSTRAINT "ProctorEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProctorAction" (
    "id" TEXT NOT NULL,
    "contestId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "kind" "ProctorActionKind" NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProctorAction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlagiarismScan" (
    "id" TEXT NOT NULL,
    "contestId" TEXT NOT NULL,
    "problemId" TEXT,
    "actorId" TEXT NOT NULL,
    "threshold" INTEGER NOT NULL,
    "status" "BackgroundStatus" NOT NULL DEFAULT 'QUEUED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),

    CONSTRAINT "PlagiarismScan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlagiarismMatch" (
    "id" TEXT NOT NULL,
    "scanId" TEXT NOT NULL,
    "leftId" TEXT NOT NULL,
    "rightId" TEXT NOT NULL,
    "similarity" INTEGER NOT NULL,
    "matchedBlocks" JSONB NOT NULL,
    "decision" "MatchDecision" NOT NULL DEFAULT 'UNREVIEWED',
    "reviewerId" TEXT,
    "reviewNote" TEXT,
    "reviewedAt" TIMESTAMP(3),

    CONSTRAINT "PlagiarismMatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiTutorInteraction" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "problemId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "status" "BackgroundStatus" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AiTutorInteraction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CodePlayback" (
    "id" TEXT NOT NULL,
    "contestId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "problemId" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "objectKey" TEXT NOT NULL,
    "durationMs" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CodePlayback_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CandidateAssessment" (
    "contestId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "timeEfficiency" INTEGER,
    "memoryEfficiency" INTEGER,
    "completionSpeed" INTEGER,
    "codeStyle" INTEGER,
    "cornerCases" INTEGER,
    "rubricVersion" TEXT NOT NULL,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CandidateAssessment_pkey" PRIMARY KEY ("contestId","userId")
);

-- CreateIndex
CREATE INDEX "Contest_tenantId_status_startsAt_idx" ON "Contest"("tenantId", "status", "startsAt");

-- CreateIndex
CREATE UNIQUE INDEX "ContestProblem_contestId_code_key" ON "ContestProblem"("contestId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "ContestProblem_contestId_position_key" ON "ContestProblem"("contestId", "position");

-- CreateIndex
CREATE INDEX "Submission_tenantId_contestId_problemId_submittedAt_idx" ON "Submission"("tenantId", "contestId", "problemId", "submittedAt");

-- CreateIndex
CREATE INDEX "Submission_tenantId_userId_submittedAt_idx" ON "Submission"("tenantId", "userId", "submittedAt");

-- CreateIndex
CREATE UNIQUE INDEX "SubmissionJudgment_submissionId_attempt_key" ON "SubmissionJudgment"("submissionId", "attempt");

-- CreateIndex
CREATE UNIQUE INDEX "ContestSnapshot_contestId_kind_key" ON "ContestSnapshot"("contestId", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "ProblemTestRevision_problemId_version_key" ON "ProblemTestRevision"("problemId", "version");

-- CreateIndex
CREATE INDEX "RejudgeBatch_contestId_status_idx" ON "RejudgeBatch"("contestId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "RejudgeBatch_tenantId_createdById_idempotencyKey_key" ON "RejudgeBatch"("tenantId", "createdById", "idempotencyKey");

-- CreateIndex
CREATE INDEX "RejudgeItem_batchId_status_idx" ON "RejudgeItem"("batchId", "status");

-- CreateIndex
CREATE INDEX "ProctorEvent_contestId_userId_happenedAt_idx" ON "ProctorEvent"("contestId", "userId", "happenedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ProctorEvent_contestId_userId_clientEventId_key" ON "ProctorEvent"("contestId", "userId", "clientEventId");

-- CreateIndex
CREATE INDEX "ProctorAction_contestId_userId_createdAt_idx" ON "ProctorAction"("contestId", "userId", "createdAt");

-- CreateIndex
CREATE INDEX "PlagiarismScan_contestId_status_idx" ON "PlagiarismScan"("contestId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "PlagiarismMatch_scanId_leftId_rightId_key" ON "PlagiarismMatch"("scanId", "leftId", "rightId");

-- CreateIndex
CREATE INDEX "AiTutorInteraction_tenantId_createdAt_idx" ON "AiTutorInteraction"("tenantId", "createdAt");

-- CreateIndex
CREATE INDEX "CodePlayback_contestId_userId_problemId_idx" ON "CodePlayback"("contestId", "userId", "problemId");

-- AddForeignKey
ALTER TABLE "Contest" ADD CONSTRAINT "Contest_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contest" ADD CONSTRAINT "Contest_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContestProblem" ADD CONSTRAINT "ContestProblem_contestId_fkey" FOREIGN KEY ("contestId") REFERENCES "Contest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContestProblem" ADD CONSTRAINT "ContestProblem_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "Problem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContestParticipant" ADD CONSTRAINT "ContestParticipant_contestId_fkey" FOREIGN KEY ("contestId") REFERENCES "Contest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContestParticipant" ADD CONSTRAINT "ContestParticipant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Submission" ADD CONSTRAINT "Submission_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Submission" ADD CONSTRAINT "Submission_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Submission" ADD CONSTRAINT "Submission_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "Problem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Submission" ADD CONSTRAINT "Submission_contestId_fkey" FOREIGN KEY ("contestId") REFERENCES "Contest"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubmissionJudgment" ADD CONSTRAINT "SubmissionJudgment_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "Submission"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubmissionJudgment" ADD CONSTRAINT "SubmissionJudgment_revisionId_fkey" FOREIGN KEY ("revisionId") REFERENCES "ProblemTestRevision"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContestScore" ADD CONSTRAINT "ContestScore_contestId_userId_fkey" FOREIGN KEY ("contestId", "userId") REFERENCES "ContestParticipant"("contestId", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContestSnapshot" ADD CONSTRAINT "ContestSnapshot_contestId_fkey" FOREIGN KEY ("contestId") REFERENCES "Contest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProblemTestRevision" ADD CONSTRAINT "ProblemTestRevision_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "Problem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RejudgeBatch" ADD CONSTRAINT "RejudgeBatch_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RejudgeBatch" ADD CONSTRAINT "RejudgeBatch_contestId_fkey" FOREIGN KEY ("contestId") REFERENCES "Contest"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RejudgeBatch" ADD CONSTRAINT "RejudgeBatch_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "Problem"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RejudgeBatch" ADD CONSTRAINT "RejudgeBatch_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RejudgeItem" ADD CONSTRAINT "RejudgeItem_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "RejudgeBatch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RejudgeItem" ADD CONSTRAINT "RejudgeItem_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "Submission"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RejudgeItem" ADD CONSTRAINT "RejudgeItem_revisionId_fkey" FOREIGN KEY ("revisionId") REFERENCES "ProblemTestRevision"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProctorEvent" ADD CONSTRAINT "ProctorEvent_contestId_userId_fkey" FOREIGN KEY ("contestId", "userId") REFERENCES "ContestParticipant"("contestId", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProctorAction" ADD CONSTRAINT "ProctorAction_contestId_userId_fkey" FOREIGN KEY ("contestId", "userId") REFERENCES "ContestParticipant"("contestId", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProctorAction" ADD CONSTRAINT "ProctorAction_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlagiarismScan" ADD CONSTRAINT "PlagiarismScan_contestId_fkey" FOREIGN KEY ("contestId") REFERENCES "Contest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlagiarismScan" ADD CONSTRAINT "PlagiarismScan_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "Problem"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlagiarismScan" ADD CONSTRAINT "PlagiarismScan_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlagiarismMatch" ADD CONSTRAINT "PlagiarismMatch_scanId_fkey" FOREIGN KEY ("scanId") REFERENCES "PlagiarismScan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlagiarismMatch" ADD CONSTRAINT "PlagiarismMatch_leftId_fkey" FOREIGN KEY ("leftId") REFERENCES "Submission"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlagiarismMatch" ADD CONSTRAINT "PlagiarismMatch_rightId_fkey" FOREIGN KEY ("rightId") REFERENCES "Submission"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlagiarismMatch" ADD CONSTRAINT "PlagiarismMatch_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiTutorInteraction" ADD CONSTRAINT "AiTutorInteraction_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiTutorInteraction" ADD CONSTRAINT "AiTutorInteraction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiTutorInteraction" ADD CONSTRAINT "AiTutorInteraction_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "Problem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CodePlayback" ADD CONSTRAINT "CodePlayback_contestId_userId_fkey" FOREIGN KEY ("contestId", "userId") REFERENCES "ContestParticipant"("contestId", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CodePlayback" ADD CONSTRAINT "CodePlayback_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "Problem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CandidateAssessment" ADD CONSTRAINT "CandidateAssessment_contestId_userId_fkey" FOREIGN KEY ("contestId", "userId") REFERENCES "ContestParticipant"("contestId", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;
