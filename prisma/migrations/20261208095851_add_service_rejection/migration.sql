-- AlterEnum
ALTER TYPE "ServiceEligibilityStatus" ADD VALUE 'REJECTED';

-- AlterTable
ALTER TABLE "healthcare_services" ADD COLUMN     "eligibilityRejectionReason" TEXT;
