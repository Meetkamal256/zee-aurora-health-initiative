-- AlterTable
ALTER TABLE "healthcare_services" ADD COLUMN     "image" TEXT,
ALTER COLUMN "defaultDurationMinutes" DROP NOT NULL;
