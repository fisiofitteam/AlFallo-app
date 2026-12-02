-- CreateTable
CREATE TABLE "ClientDeletionRequest" (
    "id" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "processedAt" TIMESTAMP(3),
    "processedBy" TEXT,
    "resolution" TEXT,

    CONSTRAINT "ClientDeletionRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommunityReport" (
    "id" TEXT NOT NULL,
    "reporterClientId" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "commentId" TEXT,
    "reason" TEXT NOT NULL,
    "details" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMP(3),
    "reviewedById" TEXT,
    "resolution" TEXT,

    CONSTRAINT "CommunityReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommunityBlock" (
    "blockerClientId" TEXT NOT NULL,
    "blockedClientId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommunityBlock_pkey" PRIMARY KEY ("blockerClientId","blockedClientId")
);

-- CreateIndex
CREATE UNIQUE INDEX "ClientDeletionRequest_clientId_key" ON "ClientDeletionRequest"("clientId");

-- CreateIndex
CREATE INDEX "ClientDeletionRequest_status_createdAt_idx" ON "ClientDeletionRequest"("status", "createdAt");

-- CreateIndex
CREATE INDEX "CommunityReport_status_createdAt_idx" ON "CommunityReport"("status", "createdAt");

-- CreateIndex
CREATE INDEX "CommunityReport_postId_idx" ON "CommunityReport"("postId");

-- CreateIndex
CREATE INDEX "CommunityReport_reporterClientId_idx" ON "CommunityReport"("reporterClientId");

-- CreateIndex
CREATE INDEX "CommunityBlock_blockedClientId_idx" ON "CommunityBlock"("blockedClientId");

-- AddForeignKey
ALTER TABLE "CommunityBlock" ADD CONSTRAINT "CommunityBlock_blockerClientId_fkey" FOREIGN KEY ("blockerClientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommunityBlock" ADD CONSTRAINT "CommunityBlock_blockedClientId_fkey" FOREIGN KEY ("blockedClientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;
