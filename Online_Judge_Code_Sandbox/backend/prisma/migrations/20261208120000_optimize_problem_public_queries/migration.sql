DROP INDEX "Problem_tenantId_status_idx";
DROP INDEX "Problem_status_visibility_idx";

CREATE INDEX "Problem_status_visibility_createdAt_idx"
ON "Problem"("status", "visibility", "createdAt");

CREATE INDEX "Problem_tenantId_status_createdAt_idx"
ON "Problem"("tenantId", "status", "createdAt");
