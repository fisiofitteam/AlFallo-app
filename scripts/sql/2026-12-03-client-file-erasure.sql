-- AlterTable
ALTER TABLE "ClientDeletionRequest" ADD COLUMN     "filesCapturedAt" TIMESTAMP(3),
ADD COLUMN     "filesLeaseUntil" TIMESTAMP(3),
ADD COLUMN     "filesReviewNote" TEXT,
ADD COLUMN     "filesVerifiedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "ClientErasureFile" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "reason" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClientErasureFile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClientStoredFile" (
    "url" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClientStoredFile_pkey" PRIMARY KEY ("url")
);

-- CreateIndex
CREATE INDEX "ClientErasureFile_requestId_status_idx" ON "ClientErasureFile"("requestId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "ClientErasureFile_requestId_url_key" ON "ClientErasureFile"("requestId", "url");

-- CreateIndex
CREATE INDEX "ClientStoredFile_clientId_idx" ON "ClientStoredFile"("clientId");

-- AddForeignKey
ALTER TABLE "ClientErasureFile" ADD CONSTRAINT "ClientErasureFile_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "ClientDeletionRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

