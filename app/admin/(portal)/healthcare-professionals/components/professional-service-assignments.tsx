"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  createProfessionalServiceAssignment,
  updateProfessionalServiceAssignmentModes,
  updateProfessionalServiceAssignmentStatus,
} from "../actions";

type AppointmentMode = "IN_PERSON" | "HOME_VISIT" | "VIRTUAL";

type ServiceOption = {
  id: string;
  name: string;
  slug: string;
  appointmentModes: {
    mode: AppointmentMode;
  }[];
};

type ProfessionalServiceAssignment = {
  id: string;
  isActive: boolean;
  eligibility: {
    isEligible: boolean;
    reasons: string[];
  };
  modes: {
    mode: AppointmentMode;
  }[];
  service: {
    id: string;
    name: string;
    slug: string;
    isActive: boolean;
    acceptsAppointments: boolean;
    appointmentModes: {
      mode: AppointmentMode;
    }[];
  };
};

interface ProfessionalServiceAssignmentsProps {
  professionalId: string;
  assignments: ProfessionalServiceAssignment[];
  assignableServices: ServiceOption[];
  canManageServices: boolean;
  canReadCredentials: boolean;
}

type Feedback = {
  type: "success" | "error";
  message: string;
};

const appointmentModeOptions: {
  value: AppointmentMode;
  label: string;
}[] = [
  { value: "IN_PERSON", label: "In-person" },
  { value: "HOME_VISIT", label: "Home visit" },
  { value: "VIRTUAL", label: "Virtual" },
];

function formatMode(mode: AppointmentMode) {
  return (
    appointmentModeOptions.find((item) => item.value === mode)?.label ?? mode
  );
}

function toggleMode(currentModes: AppointmentMode[], mode: AppointmentMode) {
  return currentModes.includes(mode)
    ? currentModes.filter((item) => item !== mode)
    : [...currentModes, mode];
}

export function ProfessionalServiceAssignments({
  professionalId,
  assignments,
  assignableServices,
  canManageServices,
  canReadCredentials,
}: ProfessionalServiceAssignmentsProps) {
  const router = useRouter();

  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [newModes, setNewModes] = useState<AppointmentMode[]>([]);

  const [editingAssignmentId, setEditingAssignmentId] = useState<string | null>(
    null,
  );
  const [editingModes, setEditingModes] = useState<AppointmentMode[]>([]);

  const [deactivatingAssignmentId, setDeactivatingAssignmentId] = useState<
    string | null
  >(null);
  const [deactivationReason, setDeactivationReason] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const selectedService = assignableServices.find(
    (service) => service.id === selectedServiceId,
  );

  function handleServiceChange(serviceId: string) {
    setSelectedServiceId(serviceId);
    setNewModes([]);
    setFeedback(null);
  }

  function handleNewModeToggle(mode: AppointmentMode) {
    setNewModes((current) => toggleMode(current, mode));
  }

  function handleEditModeToggle(mode: AppointmentMode) {
    setEditingModes((current) => toggleMode(current, mode));
  }

  function startEditing(assignment: ProfessionalServiceAssignment) {
    setEditingAssignmentId(assignment.id);
    setEditingModes(assignment.modes.map((item) => item.mode));
    setFeedback(null);
  }

  function cancelEditing() {
    setEditingAssignmentId(null);
    setEditingModes([]);
  }

  async function handleCreateAssignment() {
    if (!selectedServiceId || newModes.length === 0) {
      setFeedback({
        type: "error",
        message:
          "Select a healthcare service and at least one appointment mode.",
      });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const result = await createProfessionalServiceAssignment({
        professionalId,
        serviceId: selectedServiceId,
        modes: newModes,
      });

      if (!result.success) {
        setFeedback({
          type: "error",
          message: result.message,
        });
        return;
      }

      setSelectedServiceId("");
      setNewModes([]);

      setFeedback({
        type: "success",
        message: result.message,
      });

      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "Unable to assign this service. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleUpdateModes(assignmentId: string) {
    if (editingModes.length === 0) {
      setFeedback({
        type: "error",
        message: "Select at least one appointment mode.",
      });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const result = await updateProfessionalServiceAssignmentModes({
        assignmentId,
        modes: editingModes,
      });

      if (!result.success) {
        setFeedback({
          type: "error",
          message: result.message,
        });
        return;
      }

      setEditingAssignmentId(null);
      setEditingModes([]);

      setFeedback({
        type: "success",
        message: result.message,
      });

      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "Unable to update appointment modes. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleStatusUpdate(
    assignment: ProfessionalServiceAssignment,
    status: "ACTIVE" | "INACTIVE",
  ) {
    if (status === "ACTIVE" && !assignment.eligibility.isEligible) {
      setFeedback({
        type: "error",
        message:
          "This assignment cannot be activated because the professional is not currently eligible for this service.",
      });
      return;
    }

    const reason = deactivationReason.trim();

    if (status === "INACTIVE" && !reason) {
      setFeedback({
        type: "error",
        message: "Please provide a reason for deactivating this assignment.",
      });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const result = await updateProfessionalServiceAssignmentStatus({
        assignmentId: assignment.id,
        status,
        reason: reason || undefined,
      });

      if (!result.success) {
        setFeedback({
          type: "error",
          message: result.message,
        });
        return;
      }

      setDeactivatingAssignmentId(null);
      setDeactivationReason("");

      setFeedback({
        type: "success",
        message: result.message,
      });

      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "Unable to update the assignment status. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  const inputClassName =
    "w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

  const buttonClassName =
    "rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <section className="mt-6 rounded-xl border border-border bg-background p-6">
      <div className="mb-5">
        <h3 className="text-lg font-semibold text-foreground">
          Healthcare Service Assignments
        </h3>

        <p className="mt-1 text-sm text-brand-grey">
          Manage the healthcare services this professional is authorised to
          provide, their appointment modes, and their current eligibility.
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className={`mb-5 rounded-lg border p-3 text-sm ${
            feedback.type === "success"
              ? "border-success/30 bg-success-muted text-success"
              : "border-danger/30 bg-danger-muted text-danger"
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* Existing assignments */}
      <div className="space-y-4">
        {assignments.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border px-4 py-8 text-center">
            <p className="text-sm font-medium text-foreground">
              No healthcare services assigned
            </p>

            <p className="mt-1 text-sm text-brand-grey">
              No service assignments have been recorded for this professional.
            </p>
          </div>
        ) : (
          assignments.map((assignment) => {
            const isEditing = editingAssignmentId === assignment.id;
            const isDeactivating = deactivatingAssignmentId === assignment.id;
            const isEligible = assignment.eligibility.isEligible;

            const supportedModes = assignment.service.appointmentModes.map(
              (item) => item.mode,
            );

            return (
              <div
                key={assignment.id}
                className="rounded-lg border border-border p-4 sm:p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h4 className="font-medium text-foreground">
                      {assignment.service.name}
                    </h4>

                    <p className="mt-1 text-xs text-brand-grey">
                      {assignment.service.slug}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <span
                      className={`w-fit rounded-full px-3 py-1 text-xs font-medium ${
                        assignment.isActive
                          ? "bg-success-muted text-success"
                          : "bg-muted text-brand-grey"
                      }`}
                    >
                      Assignment: {assignment.isActive ? "Active" : "Inactive"}
                    </span>

                    <span
                      className={`w-fit rounded-full px-3 py-1 text-xs font-medium ${
                        isEligible
                          ? "bg-success-muted text-success"
                          : "bg-warning-muted text-warning"
                      }`}
                    >
                      {isEligible ? "Eligible" : "Ineligible"}
                    </span>
                  </div>
                </div>

                {/* Eligibility information */}
                <div
                  className={`mt-4 rounded-lg border p-4 ${
                    isEligible
                      ? "border-success/30 bg-success-muted/20"
                      : "border-warning/30 bg-warning-muted/20"
                  }`}
                >
                  <p className="text-sm font-semibold text-foreground">
                    {isEligible
                      ? "Eligibility requirements are satisfied"
                      : "Eligibility requirements are not currently satisfied"}
                  </p>

                  {!isEligible && (
                    <>
                      {canReadCredentials &&
                      assignment.eligibility.reasons.length > 0 ? (
                        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-foreground">
                          {assignment.eligibility.reasons.map(
                            (reason, index) => (
                              <li key={`${assignment.id}-reason-${index}`}>
                                {reason}
                              </li>
                            ),
                          )}
                        </ul>
                      ) : (
                        <p className="mt-2 text-sm text-brand-grey">
                          Detailed eligibility reasons are unavailable with your
                          current permissions.
                        </p>
                      )}

                      {assignment.isActive && (
                        <p className="mt-3 text-sm font-medium text-foreground">
                          This assignment remains administratively active but
                          must not be used for new appointment assignments until
                          eligibility is restored.
                        </p>
                      )}
                    </>
                  )}

                  {isEligible && !assignment.isActive && (
                    <p className="mt-2 text-sm text-brand-grey">
                      The professional meets the eligibility requirements, but
                      this assignment is currently inactive.
                    </p>
                  )}
                </div>

                {/* Appointment modes */}
                <div className="mt-4 border-t border-border pt-4">
                  <p className="text-xs font-medium text-brand-grey">
                    Assigned Appointment Modes
                  </p>

                  {isEditing ? (
                    <div className="mt-3 space-y-3">
                      {supportedModes.map((mode) => (
                        <label
                          key={mode}
                          className="flex cursor-pointer items-center gap-3 text-sm text-foreground"
                        >
                          <input
                            type="checkbox"
                            checked={editingModes.includes(mode)}
                            onChange={() => handleEditModeToggle(mode)}
                            disabled={isSubmitting}
                            className="h-4 w-4 rounded border-border accent-primary"
                          />

                          {formatMode(mode)}
                        </label>
                      ))}

                      <div className="flex flex-wrap gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => handleUpdateModes(assignment.id)}
                          disabled={isSubmitting}
                          className={`${buttonClassName} bg-primary text-white transition-colors hover:bg-primary/90`}
                        >
                          {isSubmitting ? "Saving..." : "Save Modes"}
                        </button>

                        <button
                          type="button"
                          onClick={cancelEditing}
                          disabled={isSubmitting}
                          className={`${buttonClassName} border border-border text-foreground hover:bg-muted`}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {assignment.modes.map((item) => (
                        <span
                          key={item.mode}
                          className="rounded-full bg-info-muted px-3 py-1 text-xs font-medium text-info"
                        >
                          {formatMode(item.mode)}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Assignment actions */}
                {canManageServices && !isEditing && (
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
                    <button
                      type="button"
                      onClick={() => startEditing(assignment)}
                      disabled={isSubmitting}
                      className={`${buttonClassName} border border-border text-foreground hover:bg-muted`}
                    >
                      Edit Modes
                    </button>

                    {assignment.isActive ? (
                      <button
                        type="button"
                        onClick={() => {
                          setDeactivatingAssignmentId(assignment.id);
                          setDeactivationReason("");
                          setFeedback(null);
                        }}
                        disabled={isSubmitting}
                        className={`${buttonClassName} border border-danger/30 text-danger hover:bg-danger-muted`}
                      >
                        Deactivate Assignment
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleStatusUpdate(assignment, "ACTIVE")}
                        disabled={isSubmitting || !isEligible}
                        title={
                          !isEligible
                            ? "The professional must meet the eligibility requirements before this assignment can be activated."
                            : undefined
                        }
                        className={`${buttonClassName} bg-primary text-white hover:bg-primary/90`}
                      >
                        Activate Assignment
                      </button>
                    )}
                  </div>
                )}

                {/* Deactivation confirmation */}
                {canManageServices && isDeactivating && (
                  <div className="mt-4 rounded-lg border border-danger/30 bg-danger-muted/20 p-4">
                    <h5 className="text-sm font-semibold text-foreground">
                      Deactivate Service Assignment
                    </h5>

                    <p className="mt-1 text-sm text-brand-grey">
                      Provide a reason for deactivating this professional&apos;s
                      assignment. The assignment record and its history will be
                      preserved.
                    </p>

                    <textarea
                      value={deactivationReason}
                      onChange={(event) =>
                        setDeactivationReason(event.target.value)
                      }
                      rows={3}
                      maxLength={2000}
                      disabled={isSubmitting}
                      placeholder="Enter the reason for deactivation..."
                      className={`${inputClassName} mt-3 resize-y`}
                    />

                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleStatusUpdate(assignment, "INACTIVE")
                        }
                        disabled={isSubmitting}
                        className={`${buttonClassName} bg-danger text-white hover:opacity-90`}
                      >
                        {isSubmitting
                          ? "Processing..."
                          : "Confirm Deactivation"}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setDeactivatingAssignmentId(null);
                          setDeactivationReason("");
                        }}
                        disabled={isSubmitting}
                        className={`${buttonClassName} border border-border text-foreground hover:bg-muted`}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Create a new assignment */}
      {canManageServices && (
        <div className="mt-6 border-t border-border pt-6">
          <h4 className="text-base font-semibold text-foreground">
            Assign a Healthcare Service
          </h4>

          <p className="mt-1 text-sm text-brand-grey">
            Only approved, active services accepting appointments are available
            for new assignments.
          </p>

          {assignableServices.length === 0 ? (
            <div className="mt-4 rounded-lg border border-dashed border-border p-4">
              <p className="text-sm text-brand-grey">
                There are currently no eligible healthcare services available to
                assign.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="professional-service"
                  className="mb-1.5 block text-sm font-medium text-foreground"
                >
                  Healthcare Service
                </label>

                <select
                  id="professional-service"
                  value={selectedServiceId}
                  onChange={(event) => handleServiceChange(event.target.value)}
                  disabled={isSubmitting}
                  className={inputClassName}
                >
                  <option value="">Select a healthcare service</option>

                  {assignableServices.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.name}
                    </option>
                  ))}
                </select>
              </div>

              {selectedService && (
                <div>
                  <p className="mb-2 text-sm font-medium text-foreground">
                    Available Appointment Modes
                  </p>

                  <p className="mb-3 text-xs text-brand-grey">
                    Select the modes this professional can provide for this
                    service.
                  </p>

                  <div className="space-y-3">
                    {selectedService.appointmentModes.map((item) => (
                      <label
                        key={item.mode}
                        className="flex cursor-pointer items-center gap-3 text-sm text-foreground"
                      >
                        <input
                          type="checkbox"
                          checked={newModes.includes(item.mode)}
                          onChange={() => handleNewModeToggle(item.mode)}
                          disabled={isSubmitting}
                          className="h-4 w-4 rounded border-border accent-primary"
                        />

                        {formatMode(item.mode)}
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleCreateAssignment}
                disabled={
                  isSubmitting || !selectedServiceId || newModes.length === 0
                }
                className={`${buttonClassName} bg-primary text-white hover:bg-primary/90`}
              >
                {isSubmitting ? "Assigning..." : "Assign Service"}
              </button>
            </div>
          )}
        </div>
      )}

      {!canManageServices && (
        <p className="mt-5 border-t border-border pt-4 text-xs text-brand-grey">
          You have read-only access to this professional&apos;s service
          assignments.
        </p>
      )}
    </section>
  );
}
