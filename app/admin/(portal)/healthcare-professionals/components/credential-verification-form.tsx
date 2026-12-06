"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { verifyCredential } from "../actions";

interface CredentialVerificationFormProps {
  credentialId: string;
}

type VerificationStatus = "VERIFIED" | "REJECTED" | "REVOKED" | "SUSPENDED";

type VerificationMethod =
  | "OFFICIAL_ONLINE_REGISTER"
  | "ISSUING_INSTITUTION"
  | "PROFESSIONAL_BODY"
  | "OTHER";

export function CredentialVerificationForm({
  credentialId,
}: CredentialVerificationFormProps) {
  const router = useRouter();

  const [verificationMethod, setVerificationMethod] =
    useState<VerificationMethod>("OFFICIAL_ONLINE_REGISTER");

  const [verificationReference, setVerificationReference] = useState("");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error" | "">("");

  async function handleVerification(status: VerificationStatus) {
    setMessage("");
    setMessageType("");

    const cleanedNotes = notes.trim();

    if (status !== "VERIFIED" && !cleanedNotes) {
      setMessage("Please provide a reason for this decision.");
      setMessageType("error");
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await verifyCredential({
        credentialId,
        status,
        verificationMethod,
        verificationReference: verificationReference.trim(),
        notes: cleanedNotes,
      });

      setMessage(result.message);
      setMessageType(result.success ? "success" : "error");

      if (result.success) {
        setVerificationReference("");
        setNotes("");
        router.refresh();
      }
    } catch {
      setMessage("Something went wrong. Please try again.");
      setMessageType("error");
    } finally {
      setIsSubmitting(false);
    }
  }

  const inputClassName =
    "mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60";

  return (
    <div className="space-y-4">
      <div>
        <h5 className="text-sm font-semibold text-foreground">
          Credential Verification
        </h5>

        <p className="mt-1 text-xs text-brand-grey">
          Record the outcome of an independent credential verification. This is
          separate from reviewing supporting documents.
        </p>
      </div>

      <div>
        <label
          htmlFor={`verification-method-${credentialId}`}
          className="text-xs font-medium text-foreground"
        >
          Verification Method
        </label>

        <select
          id={`verification-method-${credentialId}`}
          value={verificationMethod}
          onChange={(event) =>
            setVerificationMethod(event.target.value as VerificationMethod)
          }
          disabled={isSubmitting}
          className={inputClassName}
        >
          <option value="OFFICIAL_ONLINE_REGISTER">
            Official Online Register
          </option>
          <option value="ISSUING_INSTITUTION">Issuing Institution</option>
          <option value="PROFESSIONAL_BODY">Professional Body</option>
          <option value="OTHER">Other</option>
        </select>
      </div>

      <div>
        <label
          htmlFor={`verification-reference-${credentialId}`}
          className="text-xs font-medium text-foreground"
        >
          Verification Reference
          <span className="ml-1 font-normal text-brand-grey">(Optional)</span>
        </label>

        <input
          id={`verification-reference-${credentialId}`}
          type="text"
          value={verificationReference}
          onChange={(event) => setVerificationReference(event.target.value)}
          maxLength={500}
          disabled={isSubmitting}
          placeholder="Reference number or source details"
          className={inputClassName}
        />
      </div>

      <div>
        <label
          htmlFor={`verification-notes-${credentialId}`}
          className="text-xs font-medium text-foreground"
        >
          Verification Notes
        </label>

        <textarea
          id={`verification-notes-${credentialId}`}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          maxLength={2000}
          rows={3}
          disabled={isSubmitting}
          placeholder="Record the verification findings or reason for the decision..."
          className={`${inputClassName} resize-y`}
        />

        <p className="mt-1 text-right text-xs text-brand-grey">
          {notes.length}/2000
        </p>

        <p className="mt-1 text-xs text-brand-grey">
          A reason is required for Rejected, Revoked and Suspended decisions.
        </p>
      </div>

      {message && (
        <div
          role="status"
          aria-live="polite"
          className={`rounded-lg px-3 py-2.5 text-sm ${
            messageType === "success"
              ? "bg-success-muted text-success"
              : "bg-danger-muted text-danger"
          }`}
        >
          {message}
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        <button
          type="button"
          onClick={() => handleVerification("VERIFIED")}
          disabled={isSubmitting}
          className="rounded-lg bg-success px-4 py-2 text-sm font-medium text-white transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Processing..." : "Verify"}
        </button>

        <button
          type="button"
          onClick={() => handleVerification("REJECTED")}
          disabled={isSubmitting}
          className="rounded-lg bg-danger px-4 py-2 text-sm font-medium text-white transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Reject
        </button>

        <button
          type="button"
          onClick={() => handleVerification("REVOKED")}
          disabled={isSubmitting}
          className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
        >
          Revoke
        </button>

        <button
          type="button"
          onClick={() => handleVerification("SUSPENDED")}
          disabled={isSubmitting}
          className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
        >
          Suspend
        </button>
      </div>
    </div>
  );
}
