-- CreateEnum
CREATE TYPE "AvailabilityExceptionStatus" AS ENUM ('ACTIVE', 'CANCELLED');

-- AlterTable
ALTER TABLE "availability_exceptions" ADD COLUMN     "cancelledAt" TIMESTAMP(3),
ADD COLUMN     "cancelledById" TEXT,
ADD COLUMN     "status" "AvailabilityExceptionStatus" NOT NULL DEFAULT 'ACTIVE';

-- CreateIndex
CREATE INDEX "availability_exceptions_status_startAt_endAt_idx" ON "availability_exceptions"("status", "startAt", "endAt");

-- CreateIndex
CREATE INDEX "availability_exceptions_cancelledById_idx" ON "availability_exceptions"("cancelledById");

-- AddForeignKey
ALTER TABLE "availability_exceptions" ADD CONSTRAINT "availability_exceptions_cancelledById_fkey" FOREIGN KEY ("cancelledById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddConstraint
ALTER TABLE "availability_exceptions"
ADD CONSTRAINT "availability_exceptions_cancellation_state_check"
CHECK (
  (
    "status" = 'ACTIVE'
    AND "cancelledAt" IS NULL
    AND "cancelledById" IS NULL
  )
  OR
  (
    "status" = 'CANCELLED'
    AND "cancelledAt" IS NOT NULL
  )
);