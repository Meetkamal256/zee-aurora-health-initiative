"use client";

import { useState } from "react";

import CredentialForm from "./credential-form";

type Credential = {
  id: string;
  credentialName: string;
  credentialType: string;
  issuingBody: string;
  registrationNumber: string | null;
  issueDate: Date | string | null;
  expiryDate: Date | string | null;
  verificationStatus: string;
};

type CredentialEditSectionProps = {
  professionalId: string;
  credential: Credential;
  canEdit: boolean;
};

export function CredentialEditSection({
  professionalId,
  credential,
  canEdit,
}: CredentialEditSectionProps) {
  const [isEditing, setIsEditing] = useState(false);

  const isLocked =
    credential.verificationStatus === "REVOKED" ||
    credential.verificationStatus === "SUSPENDED";

  if (!canEdit || isLocked) {
    return null;
  }

  return (
    <div className="mt-4">
      {!isEditing ? (
        <button
          type="button"
          onClick={() => setIsEditing(true)}
          className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          Edit Credential
        </button>
      ) : (
        <div className="rounded-lg border border-border bg-muted/30 p-4 sm:p-5">
          <h5 className="mb-4 text-sm font-semibold text-foreground">
            Edit Credential
          </h5>

          <CredentialForm
            professionalId={professionalId}
            credential={credential}
            onCancel={() => setIsEditing(false)}
          />
        </div>
      )}
    </div>
  );
}
