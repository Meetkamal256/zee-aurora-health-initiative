-- AlterEnum
ALTER TYPE "NotificationAttemptStatus" ADD VALUE 'CANCELLED';

-- AlterTable
ALTER TABLE "notification_outbox" ADD COLUMN     "providerRequestStartedAt" TIMESTAMP(3);
