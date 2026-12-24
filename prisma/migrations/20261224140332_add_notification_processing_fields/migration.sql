-- AlterTable
ALTER TABLE "notification_outbox" ADD COLUMN     "processingStartedAt" TIMESTAMP(3),
ADD COLUMN     "processingToken" TEXT;

-- CreateIndex
CREATE INDEX "notification_outbox_status_processingStartedAt_idx" ON "notification_outbox"("status", "processingStartedAt");
