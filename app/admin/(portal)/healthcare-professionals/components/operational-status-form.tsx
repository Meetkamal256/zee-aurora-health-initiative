"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { updateProfessionalOperationalStatus } from "../actions";

interface OperationalStatusFormProps {
  professionalId: string;
  operationalStatus: "ACTIVE" | "INACTIVE";
  profileStatus: "PENDING" | "APPROVED" | "REJECTED";
}

export function OperationalStatusForm({
  professionalId,
  operationalStatus,
  profileStatus,
}: OperationalStatusFormProps) {
  const router = useRouter();

  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const isActive = operationalStatus === "ACTIVE";
  const canActivate = profileStatus === "APPROVED";

  async function handleStatusChange() {
    setError("");
    setSuccess("");

    if (isActive && !reason.trim()) {
      setError("Please provide a reason for deactivation.");
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const result = await updateProfessionalOperationalStatus({
        professionalId,
        status: isActive ? "INACTIVE" : "ACTIVE",
        reason: reason.trim(),
      });
      
      if (!result.success) {
        setError(result.message);
        return;
      }
      
      setSuccess(result.message);
      setReason("");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }
  
  return (
    <div className="space-y-4">
      <div>
        <h4 className="text-sm font-semibold text-foreground">
          Operational Status
        </h4>

        <p className="mt-1 text-sm text-brand-grey">
          Manage whether this healthcare professional is available for
          operational assignment.
        </p>
      </div>

      {isActive && (
        <div>
          <label
            htmlFor="deactivation-reason"
            className="mb-2 block text-sm font-medium text-foreground"
          >
            Reason for deactivation
          </label>

          <textarea
            id="deactivation-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={2000}
            rows={3}
            placeholder="Explain why this professional is being deactivated..."
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
          />

          <p className="mt-1 text-xs text-brand-grey">
            A reason is required and will be recorded in the audit log.
          </p>
        </div>
      )}

      {!isActive && !canActivate && (
        <p className="rounded-lg bg-muted p-3 text-sm text-brand-grey">
          This professional&apos;s profile must be approved before operational
          activation.
        </p>
      )}

      {error && (
        <p className="rounded-lg bg-danger-muted p-3 text-sm text-danger">
          {error}
        </p>
      )}

      {success && (
        <p className="rounded-lg bg-success-muted p-3 text-sm text-success">
          {success}
        </p>
      )}

      <button
        type="button"
        onClick={handleStatusChange}
        disabled={isSubmitting || (!isActive && !canActivate)}
        className={`rounded-lg px-4 py-2.5 text-sm font-medium text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
          isActive
            ? "bg-danger hover:opacity-90"
            : "bg-success hover:opacity-90"
        }`}
      >
        {isSubmitting
          ? "Updating..."
          : isActive
            ? "Deactivate Professional"
            : "Activate Professional"}
      </button>
    </div>
  );
}
