"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { createCredential, updateCredential } from "../actions";

type Credential = {
  id: string;
  credentialName: string;
  credentialType: string;
  issuingBody: string;
  registrationNumber: string | null;
  issueDate: Date | string | null;
  expiryDate: Date | string | null;
};

type CredentialFormProps = {
  professionalId: string;
  credential?: Credential;
  hasExistingCredentials?: boolean;
  onCancel?: () => void;
};

type MessageType = "success" | "error";

const credentialTypes = [
  { value: "DEGREE", label: "Degree" },
  { value: "PROFESSIONAL_LICENSE", label: "Professional License" },
  { value: "SPECIALIST_CERTIFICATION", label: "Specialist Certification" },
  { value: "TRAINING_CERTIFICATE", label: "Training Certificate" },
  { value: "OTHER", label: "Other" },
];

function formatDateForInput(date: Date | string | null | undefined) {
  if (!date) return "";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) return "";

  return value.toISOString().slice(0, 10);
}

export default function CredentialForm({
  professionalId,
  credential,
  hasExistingCredentials = false,
  onCancel,
}: CredentialFormProps) {
  const router = useRouter();

  const isEditMode = Boolean(credential);

  const [credentialName, setCredentialName] = useState(
    credential?.credentialName ?? "",
  );
  const [credentialType, setCredentialType] = useState(
    credential?.credentialType ?? "DEGREE",
  );
  const [issuingBody, setIssuingBody] = useState(credential?.issuingBody ?? "");
  const [registrationNumber, setRegistrationNumber] = useState(
    credential?.registrationNumber ?? "",
  );
  const [issueDate, setIssueDate] = useState(
    formatDateForInput(credential?.issueDate),
  );
  const [expiryDate, setExpiryDate] = useState(
    formatDateForInput(credential?.expiryDate),
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formMessage, setFormMessage] = useState("");
  const [messageType, setMessageType] = useState<MessageType>("success");

  function resetForm() {
    setCredentialName("");
    setCredentialType("DEGREE");
    setIssuingBody("");
    setRegistrationNumber("");
    setIssueDate("");
    setExpiryDate("");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setIsSubmitting(true);
    setFormMessage("");

    try {
      const result =
        isEditMode && credential
          ? await updateCredential({
              credentialId: credential.id,
              credentialName,
              credentialType,
              issuingBody,
              registrationNumber,
              issueDate,
              expiryDate,
            })
          : await createCredential({
              professionalId,
              credentialName,
              credentialType,
              issuingBody,
              registrationNumber,
              issueDate,
              expiryDate,
            });

      if (!result.success) {
        throw new Error(result.message);
      }

      setMessageType("success");
      setFormMessage(result.message);

      if (!isEditMode) {
        resetForm();
      }

      router.refresh();
    } catch (error) {
      setMessageType("error");
      setFormMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {!isEditMode && (
        <p className="text-sm leading-6 text-brand-grey">
          Add each qualification, professional licence, or certification
          separately. Each credential will have its own supporting document and
          document history.
        </p>
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div>
          <label
            htmlFor="credentialName"
            className="mb-2 block text-sm font-medium text-foreground"
          >
            Credential Name *
          </label>

          <input
            id="credentialName"
            name="credentialName"
            type="text"
            required
            value={credentialName}
            onChange={(event) => setCredentialName(event.target.value)}
            disabled={isSubmitting}
            placeholder="e.g. Bachelor of Nursing Science"
            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
          />
        </div>

        <div>
          <label
            htmlFor="credentialType"
            className="mb-2 block text-sm font-medium text-foreground"
          >
            Credential Type *
          </label>

          <select
            id="credentialType"
            name="credentialType"
            required
            value={credentialType}
            onChange={(event) => setCredentialType(event.target.value)}
            disabled={isSubmitting}
            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
          >
            {credentialTypes.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="issuingBody"
            className="mb-2 block text-sm font-medium text-foreground"
          >
            Issuing Body *
          </label>

          <input
            id="issuingBody"
            name="issuingBody"
            type="text"
            required
            value={issuingBody}
            onChange={(event) => setIssuingBody(event.target.value)}
            disabled={isSubmitting}
            placeholder="e.g. Nursing and Midwifery Council"
            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
          />
        </div>

        <div>
          <label
            htmlFor="registrationNumber"
            className="mb-2 block text-sm font-medium text-foreground"
          >
            Registration Number
          </label>

          <input
            id="registrationNumber"
            name="registrationNumber"
            type="text"
            value={registrationNumber}
            onChange={(event) => setRegistrationNumber(event.target.value)}
            disabled={isSubmitting}
            placeholder="Optional"
            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
          />
        </div>

        <div>
          <label
            htmlFor="issueDate"
            className="mb-2 block text-sm font-medium text-foreground"
          >
            Issue Date
          </label>

          <input
            id="issueDate"
            name="issueDate"
            type="date"
            value={issueDate}
            onChange={(event) => setIssueDate(event.target.value)}
            disabled={isSubmitting}
            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
          />
        </div>

        <div>
          <label
            htmlFor="expiryDate"
            className="mb-2 block text-sm font-medium text-foreground"
          >
            Expiry Date
          </label>

          <input
            id="expiryDate"
            name="expiryDate"
            type="date"
            min={issueDate || undefined}
            value={expiryDate}
            onChange={(event) => setExpiryDate(event.target.value)}
            disabled={isSubmitting}
            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
          />
        </div>
      </div>

      {formMessage && (
        <div
          className={`rounded-lg border p-4 text-sm ${
            messageType === "success"
              ? "border-success/30 bg-success-muted text-success"
              : "border-danger/30 bg-danger-muted text-danger"
          }`}
          role={messageType === "success" ? "status" : "alert"}
          aria-live="polite"
        >
          {formMessage}
        </div>
      )}

      <div className="flex justify-end gap-3">
        {isEditMode && onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="rounded-lg border border-border px-6 py-3 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-60"
          >
            Cancel
          </button>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-primary px-6 py-3 text-sm font-medium text-brand-white! transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting
            ? "Saving..."
            : isEditMode
              ? "Save Changes"
              : hasExistingCredentials
                ? "Add Another Credential"
                : "Add Credential"}
        </button>
      </div>
    </form>
  );
}
