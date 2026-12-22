"use client";

import { useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { FiAlertTriangle, FiX } from "react-icons/fi";

import { cancelAppointment } from "../actions/cancel-appointment";

type AppointmentCancellationReason =
  | "PATIENT_REQUEST"
  | "PROFESSIONAL_UNAVAILABLE"
  | "LOCATION_UNAVAILABLE"
  | "ORGANISATION_CLOSURE"
  | "SCHEDULING_CONFLICT"
  | "DUPLICATE_REQUEST"
  | "SERVICE_UNAVAILABLE"
  | "OTHER";

interface AppointmentCancelDialogProps {
  appointmentId: string;
  appointmentReference: string;
}

const CANCELLATION_REASONS: {
  value: AppointmentCancellationReason;
  label: string;
}[] = [
  { value: "PATIENT_REQUEST", label: "Patient Request" },
  {
    value: "PROFESSIONAL_UNAVAILABLE",
    label: "Professional Unavailable",
  },
  { value: "LOCATION_UNAVAILABLE", label: "Location Unavailable" },
  { value: "ORGANISATION_CLOSURE", label: "Organisation Closure" },
  { value: "SCHEDULING_CONFLICT", label: "Scheduling Conflict" },
  { value: "DUPLICATE_REQUEST", label: "Duplicate Request" },
  { value: "SERVICE_UNAVAILABLE", label: "Service Unavailable" },
  { value: "OTHER", label: "Other" },
];

export default function AppointmentCancelDialog({
  appointmentId,
  appointmentReference,
}: AppointmentCancelDialogProps) {
  const router = useRouter();

  const [isOpen, setIsOpen] = useState(false);
  const [reason, setReason] = useState<AppointmentCancellationReason | "">("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleClose() {
    if (isPending) return;

    setIsOpen(false);
    setReason("");
    setError("");
  }

  function handleCancelAppointment() {
    if (!reason) {
      setError("Please select a cancellation reason.");
      return;
    }

    setError("");

    startTransition(async () => {
      const result = await cancelAppointment({
        appointmentId,
        cancellationReason: reason,
      });

      if (!result.success) {
        setError(result.message);
        return;
      }

      setIsOpen(false);
      router.refresh();
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-danger/30 px-4 text-sm font-medium text-danger transition-colors hover:bg-danger hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger focus-visible:ring-offset-2"
      >
        <FiX size={16} aria-hidden="true" />
        Cancel Appointment
      </button>

      {isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-100 flex items-start justify-center overflow-y-auto bg-black/50 p-3 sm:items-center sm:p-4"
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                handleClose();
              }
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                handleClose();
              }
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="cancel-appointment-title"
              className="my-auto box-border w-full min-w-0 max-w-md overflow-hidden rounded-xl border border-border bg-background p-4 shadow-xl sm:p-6"
            >
              {/* Dialog header */}
              <div className="flex min-w-0 items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-danger/10 text-danger">
                    <FiAlertTriangle size={20} aria-hidden="true" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h2
                      id="cancel-appointment-title"
                      className="text-base font-semibold text-foreground sm:text-lg"
                    >
                      Cancel Appointment
                    </h2>

                    <p className="mt-1 wrap-break-word text-sm text-brand-grey">
                      Appointment {appointmentReference}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleClose}
                  disabled={isPending}
                  aria-label="Close dialog"
                  className="shrink-0 rounded-lg p-1 text-brand-grey transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <FiX size={20} aria-hidden="true" />
                </button>
              </div>

              {/* Warning message */}
              <div className="mt-5 rounded-lg border border-danger/20 bg-danger/5 p-3 sm:p-4">
                <p className="wrap-break-word text-sm leading-relaxed text-foreground">
                  Are you sure you want to cancel this appointment? This action
                  cannot be undone through this dialog.
                </p>
              </div>

              {/* Cancellation reason */}
              <div className="mt-5 min-w-0">
                <label
                  htmlFor="cancellation-reason"
                  className="mb-2 block text-sm font-medium text-foreground"
                >
                  Cancellation Reason
                  <span className="ml-1 text-danger">*</span>
                </label>

                <select
                  id="cancellation-reason"
                  value={reason}
                  onChange={(event) => {
                    setReason(
                      event.target.value as AppointmentCancellationReason | "",
                    );
                    setError("");
                  }}
                  disabled={isPending}
                  className="box-border h-11 w-full min-w-0 rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="">Select a cancellation reason</option>

                  {CANCELLATION_REASONS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Error message */}
              {error && (
                <p
                  role="alert"
                  className="mt-3 wrap-break-word text-sm leading-relaxed text-danger"
                >
                  {error}
                </p>
              )}

              {/* Dialog actions */}
              <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={isPending}
                  className="inline-flex min-h-10 w-full items-center justify-center rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                >
                  Keep Appointment
                </button>
                
                <button
                  type="button"
                  onClick={handleCancelAppointment}
                  disabled={isPending || !reason}
                  className="inline-flex min-h-10 w-full items-center justify-center rounded-lg bg-danger px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-danger/90 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                >
                  {isPending ? "Cancelling..." : "Confirm Cancellation"}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
