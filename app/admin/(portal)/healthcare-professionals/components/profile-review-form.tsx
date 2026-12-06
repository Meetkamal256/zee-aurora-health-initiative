"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { reviewProfessionalProfile } from "../actions";

interface ProfileReviewFormProps {
  professionalId: string;
}

export function ProfileReviewForm({ professionalId }: ProfileReviewFormProps) {
  const router = useRouter();

  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  
  async function handleReview(status: "APPROVED" | "REJECTED") {
    setError("");
    setSuccess("");
    
    const trimmedReason = reason.trim();
    
    if (status === "REJECTED" && !trimmedReason) {
      setError("Please provide a reason for rejecting this profile.");
      return;
    }
    
    if (trimmedReason.length > 2000) {
      setError("The review reason must not exceed 2,000 characters.");
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const result = await reviewProfessionalProfile({
        professionalId,
        status,
        reason: trimmedReason,
      });
      
      if (!result.success) {
        setError(result.message);
        return;
      }
      
      setSuccess(result.message);
      setReason("");
      router.refresh();
    } catch (error) {
      console.error("Profile review failed:", error);
      setError("Unable to review this profile. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }
  
  return (
    <div className="space-y-4">
      <div>
        <h4 className="text-sm font-semibold text-foreground">
          Profile Review
        </h4>
        
        <p className="mt-1 text-sm text-brand-grey">
          Approve this professional's profile or reject it with a reason. This
          decision does not change their operational status.
        </p>
      </div>
      
      <div>
        <label
          htmlFor="profile-review-reason"
          className="mb-2 block text-sm font-medium text-foreground"
        >
          Review Reason
        </label>
        
        <textarea
          id="profile-review-reason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={2000}
          rows={3}
          placeholder="Provide a reason if rejecting this profile..."
          disabled={isSubmitting}
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-brand-grey focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60"
        />
        
        <p className="mt-1 text-right text-xs text-brand-grey">
          {reason.length}/2000
        </p>
      </div>
      
      {error && (
        <p className="rounded-lg bg-danger-muted px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}
      
      {success && (
        <p className="rounded-lg bg-success-muted px-3 py-2 text-sm text-success">
          {success}
        </p>
      )}
      
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => handleReview("APPROVED")}
          disabled={isSubmitting}
          className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white! transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Processing..." : "Approve Profile"}
        </button>
        
        <button
          type="button"
          onClick={() => handleReview("REJECTED")}
          disabled={isSubmitting}
          className="rounded-lg border border-danger px-4 py-2.5 text-sm font-medium text-danger transition-colors hover:bg-danger-muted disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Processing..." : "Reject Profile"}
        </button>
      </div>
    </div>
  );
}
