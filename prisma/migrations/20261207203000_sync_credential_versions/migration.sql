-- AlterTable
ALTER TABLE "professional_credential_documents"
ADD COLUMN "previousVersionId" TEXT,
ADD COLUMN "versionNumber" INTEGER NOT NULL DEFAULT 1;

-- CreateIndex
CREATE UNIQUE INDEX "professional_credential_documents_credentialId_versionNumbe_key" ON "professional_credential_documents"("credentialId", "versionNumber");

-- CreateIndex
CREATE UNIQUE INDEX "professional_credential_documents_previousVersionId_key" ON "professional_credential_documents"("previousVersionId");

-- AddForeignKey
ALTER TABLE "professional_credential_documents" ADD CONSTRAINT "professional_credential_documents_previousVersionId_fkey" FOREIGN KEY ("previousVersionId") REFERENCES "professional_credential_documents"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
