"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { reviewCredentialDocument } from "../actions";

interface CredentialDocumentReviewFormProps {
  documentId: string;
}

type ReviewStatus = "ACCEPTED" | "REJECTED";

export function CredentialDocumentReviewForm({
  documentId,
}: CredentialDocumentReviewFormProps) {
  const router = useRouter();
  
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error" | null>(
    null,
  );
  
  async function handleReview(status: ReviewStatus) {
    // Rejection requires an explanation.
    if (status === "REJECTED" && !notes.trim()) {
      setMessage("Please provide a reason for rejecting this document.");
      setMessageType("error");
      return;
    }
    
    setIsSubmitting(true);
    setMessage("");
    setMessageType(null);
    
    try {
      const result = await reviewCredentialDocument({
        documentId,
        status,
        notes: notes.trim() || undefined,
      });
      
      if (!result.success) {
        setMessage(result.message);
        setMessageType("error");
        return;
      }
      
      setMessage(result.message);
      setMessageType("success");
      setNotes("");

      // Refresh the page to show the updated review status and history.
      router.refresh();
    } catch {
      setMessage("Something went wrong. Please try again.");
      setMessageType("error");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-3">
      <div>
        <h6 className="text-sm font-semibold text-foreground">
          Review Document
        </h6>

        <p className="mt-1 text-xs text-brand-grey">
          Review the uploaded document and record your decision.
        </p>
      </div>
      
      <div>
        <label
          htmlFor={`review-notes-${documentId}`}
          className="mb-2 block text-xs font-medium text-foreground"
        >
          Review Notes
        </label>
        
        <textarea
          id={`review-notes-${documentId}`}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Add comments or explain your decision..."
          rows={3}
          maxLength={2000}
          disabled={isSubmitting}
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-brand-grey focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60"
        />
        
        <p className="mt-1 text-right text-xs text-brand-grey">
          {notes.length}/2000 characters
        </p>
      </div>
      
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => handleReview("ACCEPTED")}
          disabled={isSubmitting}
          className="rounded-lg bg-success px-4 py-2 text-sm font-medium text-white transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Processing..." : "Accept Document"}
        </button>
        
        <button
          type="button"
          onClick={() => handleReview("REJECTED")}
          disabled={isSubmitting}
          className="rounded-lg border border-danger px-4 py-2 text-sm font-medium text-danger transition-colors hover:bg-danger-muted disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Processing..." : "Reject Document"}
        </button>
      </div>
      
      {message && (
        <p
          role="status"
          aria-live="polite"
          className={`rounded-lg px-3 py-2 text-sm ${
            messageType === "success"
              ? "bg-success-muted text-success"
              : "bg-danger-muted text-danger"
          }`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
