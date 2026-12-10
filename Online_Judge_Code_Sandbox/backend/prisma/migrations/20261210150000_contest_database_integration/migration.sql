ALTER TABLE "Contests"
ADD COLUMN "tenantId" TEXT,
ADD COLUMN "freezeMinutes" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "proctoring" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "codePlayback" BOOLEAN NOT NULL DEFAULT false;

UPDATE "Contests" AS contest
SET "tenantId" = membership."tenantId"
FROM "TenantMember" AS membership
WHERE contest."createdBy" = membership."userId"
  AND contest."tenantId" IS NULL
  AND (
    SELECT COUNT(*)
    FROM "TenantMember" AS owner_membership
    WHERE owner_membership."userId" = contest."createdBy"
  ) = 1;

CREATE INDEX "Contests_tenantId_status_startTime_idx"
ON "Contests"("tenantId", "status", "startTime");

ALTER TABLE "Contests"
ADD CONSTRAINT "Contests_tenantId_fkey"
FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE SET NULL ON UPDATE CASCADE;
