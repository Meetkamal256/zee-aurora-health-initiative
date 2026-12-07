"use client";

import { useEffect, useState, useTransition } from "react";

import { uploadCredentialDocument } from "../actions";

type MessageType = "success" | "error";

type CredentialDocumentUploadFormProps = {
  credentialId: string;
  hasExistingDocument?: boolean;
};

export function CredentialDocumentUploadForm({
  credentialId,
  hasExistingDocument = false,
}: CredentialDocumentUploadFormProps) {
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<MessageType>("success");
  const [isPending, startTransition] = useTransition();

  const actionLabel = hasExistingDocument
    ? "Replace supporting document"
    : "Upload supporting document";

  // Automatically dismiss success messages after five seconds.
  // Error messages remain visible until the next submission attempt.
  useEffect(() => {
    if (!message || messageType !== "success") return;

    const timeoutId = window.setTimeout(() => {
      setMessage("");
    }, 5000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [message, messageType]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (!file) {
      setMessageType("error");
      setMessage("Please select a document to upload.");
      return;
    }

    const formData = new FormData();
    formData.append("credentialId", credentialId);
    formData.append("file", file);

    startTransition(async () => {
      try {
        const result = await uploadCredentialDocument(formData);

        setMessageType(result.success ? "success" : "error");
        setMessage(result.message);

        if (result.success) {
          setFile(null);

          const input = document.getElementById(
            `credential-file-${credentialId}`,
          ) as HTMLInputElement | null;

          if (input) {
            input.value = "";
          }
        }
      } catch {
        setMessageType("error");
        setMessage("Unable to upload the document. Please try again.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-3">
      <div>
        <label
          htmlFor={`credential-file-${credentialId}`}
          className="mb-2 block text-sm font-medium text-foreground"
        >
          {actionLabel}
        </label>

        {hasExistingDocument && (
          <p className="mb-3 text-xs leading-5 text-brand-grey">
            This uploads a new version for this credential. The previously
            accepted document remains valid unless the replacement is accepted.
            Previous versions are retained in the document history.
          </p>
        )}

        <label
          htmlFor={`credential-file-${credentialId}`}
          className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-primary/40 bg-primary/5 px-4 py-8 text-center transition hover:border-primary hover:bg-primary/10"
        >
          <span className="mb-2 text-2xl text-primary">↑</span>

          <span className="break-all text-sm font-semibold text-foreground">
            {file ? file.name : "Select a document from your device"}
          </span>

          <span className="mt-1 text-xs text-brand-grey">
            {file
              ? "Click to choose a different file"
              : "Click here to browse your files"}
          </span>

          <span className="mt-3 rounded-md bg-primary px-4 py-2 text-sm font-medium text-white">
            Choose file
          </span>
        </label>

        <input
          id={`credential-file-${credentialId}`}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          onChange={(event) => {
            setFile(event.target.files?.[0] ?? null);
            setMessage("");
          }}
          disabled={isPending}
          className="sr-only"
        />

        <p className="mt-2 text-xs text-brand-grey">
          Accepted formats: PDF, JPG and PNG. Maximum size: 10 MB.
        </p>
      </div>

      {message && (
        <div
          className={`rounded-lg border p-4 text-sm ${
            messageType === "success"
              ? "border-success/30 bg-success-muted text-success"
              : "border-danger/30 bg-danger-muted text-danger"
          }`}
          role={messageType === "success" ? "status" : "alert"}
          aria-live="polite"
        >
          {message}
        </div>
      )}

      <button
        type="submit"
        disabled={isPending || !file}
        className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isPending
          ? "Uploading..."
          : hasExistingDocument
            ? "Replace document"
            : "Upload document"}
      </button>
    </form>
  );
}
