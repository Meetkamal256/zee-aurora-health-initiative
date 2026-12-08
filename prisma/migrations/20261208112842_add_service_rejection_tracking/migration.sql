-- AlterTable
ALTER TABLE "healthcare_services" ADD COLUMN     "eligibilityRejectedAt" TIMESTAMP(3),
ADD COLUMN     "eligibilityRejectedById" TEXT;

-- AddForeignKey
ALTER TABLE "healthcare_services" ADD CONSTRAINT "healthcare_services_eligibilityRejectedById_fkey" FOREIGN KEY ("eligibilityRejectedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
