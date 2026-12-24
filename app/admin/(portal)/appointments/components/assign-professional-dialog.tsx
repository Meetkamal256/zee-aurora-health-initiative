"use client";

import { useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { FiAlertCircle, FiRefreshCw, FiUserPlus, FiX } from "react-icons/fi";

import { assignAppointmentProfessional } from "../actions/assign-appointment-professional";
import { getAssignableProfessionals } from "../data/get-assignable-professionals";

type AssignmentData = NonNullable<
  Awaited<ReturnType<typeof getAssignableProfessionals>>
>;

interface AssignProfessionalDialogProps {
  appointmentId: string;
  appointmentReference: string;
  currentProfessionalName: string;
  assignmentData: AssignmentData;
}

export default function AssignProfessionalDialog({
  appointmentId,
  appointmentReference,
  currentProfessionalName,
  assignmentData,
}: AssignProfessionalDialogProps) {
  const router = useRouter();

  const [isOpen, setIsOpen] = useState(false);
  const [professionalId, setProfessionalId] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const isReassignment = Boolean(assignmentData.currentProfessionalId);

  // Never offer the currently assigned professional as a new selection.
  const availableProfessionals = assignmentData.professionals.filter(
    (professional) => professional.id !== assignmentData.currentProfessionalId,
  );

  function handleClose() {
    if (isPending) return;

    setIsOpen(false);
    setProfessionalId("");
    setReason("");
    setError("");
  }

  function handleAssignProfessional() {
    if (!professionalId) {
      setError("Please select a healthcare professional.");
      return;
    }

    if (isReassignment && !reason.trim()) {
      setError(
        "Please provide a reason for changing the assigned professional.",
      );
      return;
    }

    setError("");

    startTransition(async () => {
      const result = await assignAppointmentProfessional(
        appointmentId,
        professionalId,
        reason,
      );

      if (!result.success) {
        setError(result.message);
        return;
      }

      setIsOpen(false);
      setProfessionalId("");
      setReason("");
      router.refresh();
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-primary/30 px-4 text-sm font-medium text-primary transition-colors hover:bg-primary hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
      >
        {isReassignment ? (
          <FiRefreshCw size={16} aria-hidden="true" />
        ) : (
          <FiUserPlus size={16} aria-hidden="true" />
        )}
        {isReassignment ? "Change Professional" : "Assign Professional"}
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
              aria-labelledby="assign-professional-title"
              className="my-auto box-border w-full min-w-0 max-w-lg overflow-hidden rounded-xl border border-border bg-background p-4 shadow-xl sm:p-6"
            >
              {/* Dialog header */}
              <div className="flex min-w-0 items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    {isReassignment ? (
                      <FiRefreshCw size={20} aria-hidden="true" />
                    ) : (
                      <FiUserPlus size={20} aria-hidden="true" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h2
                      id="assign-professional-title"
                      className="text-base font-semibold text-foreground sm:text-lg"
                    >
                      {isReassignment
                        ? "Change Healthcare Professional"
                        : "Assign Healthcare Professional"}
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

              {/* Current assignment */}
              {isReassignment && (
                <div className="mt-5 rounded-lg border border-border bg-muted p-3 sm:p-4">
                  <p className="text-xs font-medium text-brand-grey">
                    Currently Assigned Professional
                  </p>

                  <p className="mt-1 text-sm font-medium text-foreground">
                    {currentProfessionalName}
                  </p>
                </div>
              )}

              {/* Service and appointment requirements */}
              <div className="mt-5 grid grid-cols-1 gap-3 rounded-lg border border-border p-3 sm:grid-cols-2 sm:p-4">
                <div>
                  <p className="text-xs font-medium text-brand-grey">
                    Healthcare Service
                  </p>
                  <p className="mt-1 text-sm text-foreground">
                    {assignmentData.serviceName}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium text-brand-grey">
                    Appointment Mode
                  </p>
                  <p className="mt-1 text-sm text-foreground">
                    {assignmentData.mode?.replaceAll("_", " ") ??
                      "Not provided"}
                  </p>
                </div>

                {assignmentData.location && (
                  <div className="sm:col-span-2">
                    <p className="text-xs font-medium text-brand-grey">
                      Healthcare Location
                    </p>
                    <p className="mt-1 text-sm text-foreground">
                      {assignmentData.location.name}
                    </p>
                  </div>
                )}
              </div>

              {/* Eligibility information */}
              {assignmentData.message && (
                <div className="mt-5 flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/5 p-3">
                  <FiAlertCircle
                    className="mt-0.5 shrink-0 text-warning"
                    size={17}
                    aria-hidden="true"
                  />
                  <p className="text-sm leading-relaxed text-foreground">
                    {assignmentData.message}
                  </p>
                </div>
              )}

              {isReassignment &&
                !availableProfessionals.length &&
                !assignmentData.message && (
                  <div className="mt-5 rounded-lg border border-warning/30 bg-warning/5 p-3">
                    <p className="text-sm leading-relaxed text-foreground">
                      No other eligible professionals are currently available
                      for this appointment. The existing assignment has not been
                      changed.
                    </p>
                  </div>
                )}

              {/* Professional selection */}
              {availableProfessionals.length > 0 && (
                <div className="mt-5 min-w-0">
                  <label
                    htmlFor="appointment-professional"
                    className="mb-2 block text-sm font-medium text-foreground"
                  >
                    Select Healthcare Professional
                    <span className="ml-1 text-danger">*</span>
                  </label>

                  <select
                    id="appointment-professional"
                    value={professionalId}
                    onChange={(event) => {
                      setProfessionalId(event.target.value);
                      setError("");
                    }}
                    disabled={isPending}
                    className="box-border h-11 w-full min-w-0 rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="">Select a professional</option>

                    {availableProfessionals.map((professional) => (
                      <option key={professional.id} value={professional.id}>
                        {professional.firstName} {professional.lastName}
                
                        {professional.jobTitle}
                        {professional.specialty
                          ? ` (${professional.specialty})`
                          : ""}
                      </option>
                    ))}
                  </select>

                  <p className="mt-2 text-xs text-brand-grey">
                    Only professionals who meet the service, credential, mode
                    and location requirements are listed.
                  </p>
                </div>
              )}

              {/* Reassignment reason */}
              {isReassignment && availableProfessionals.length > 0 && (
                <div className="mt-5 min-w-0">
                  <label
                    htmlFor="professional-assignment-reason"
                    className="mb-2 block text-sm font-medium text-foreground"
                  >
                    Reason for Changing Professional
                    <span className="ml-1 text-danger">*</span>
                  </label>

                  <textarea
                    id="professional-assignment-reason"
                    rows={3}
                    value={reason}
                    onChange={(event) => {
                      setReason(event.target.value);
                      setError("");
                    }}
                    disabled={isPending}
                    placeholder="Explain why the professional is being changed..."
                    className="box-border w-full min-w-0 resize-y rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-brand-grey focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </div>
              )}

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
                  Close
                </button>

                {availableProfessionals.length > 0 && (
                  <button
                    type="button"
                    onClick={handleAssignProfessional}
                    disabled={
                      isPending ||
                      !professionalId ||
                      (isReassignment && !reason.trim())
                    }
                    className="inline-flex min-h-10 w-full items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                  >
                    {isPending
                      ? "Saving..."
                      : isReassignment
                        ? "Change Professional"
                        : "Assign Professional"}
                  </button>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
