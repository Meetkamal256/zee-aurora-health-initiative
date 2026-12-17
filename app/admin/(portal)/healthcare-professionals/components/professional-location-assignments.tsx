"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  createProfessionalLocationAssignment,
  updateProfessionalLocationAssignmentStatus,
} from "../location-actions";

type LocationType = "CLINIC" | "HOSPITAL" | "HEALTHCARE_CENTRE" | "OTHER";

type LocationOption = {
  id: string;
  name: string;
  slug: string;
  type: LocationType;
  addressLine1: string;
  city: string;
  state: string;
  country: string;
};

type ProfessionalLocationAssignment = {
  id: string;
  professionalId: string;
  locationId: string;
  isActive: boolean;
  location: {
    id: string;
    name: string;
    slug: string;
    type: LocationType;
    addressLine1: string;
    addressLine2: string | null;
    city: string;
    state: string;
    country: string;
    isActive: boolean;
  };
};

interface ProfessionalLocationAssignmentsProps {
  professionalId: string;
  assignments: ProfessionalLocationAssignment[];
  assignableLocations: LocationOption[];
  canManageLocations: boolean;
}

type Feedback = {
  type: "success" | "error";
  message: string;
};

function formatLocationType(type: LocationType) {
  const labels: Record<LocationType, string> = {
    CLINIC: "Clinic",
    HOSPITAL: "Hospital",
    HEALTHCARE_CENTRE: "Healthcare Centre",
    OTHER: "Other",
  };

  return labels[type];
}

export function ProfessionalLocationAssignments({
  professionalId,
  assignments,
  assignableLocations,
  canManageLocations,
}: ProfessionalLocationAssignmentsProps) {
  const router = useRouter();

  const [selectedLocationId, setSelectedLocationId] = useState("");

  const [deactivatingAssignmentId, setDeactivatingAssignmentId] = useState<
    string | null
  >(null);

  const [deactivationReason, setDeactivationReason] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  async function handleCreateAssignment() {
    if (!selectedLocationId) {
      setFeedback({
        type: "error",
        message: "Please select a healthcare location.",
      });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const result = await createProfessionalLocationAssignment({
        professionalId,
        locationId: selectedLocationId,
      });

      if (!result.success) {
        setFeedback({
          type: "error",
          message: result.message,
        });
        return;
      }

      setSelectedLocationId("");

      setFeedback({
        type: "success",
        message: result.message,
      });

      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "Unable to assign this location. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleStatusUpdate(
    assignment: ProfessionalLocationAssignment,
    status: "ACTIVE" | "INACTIVE",
  ) {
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
      const result = await updateProfessionalLocationAssignmentStatus({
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
          Healthcare Location Assignments
        </h3>

        <p className="mt-1 text-sm text-brand-grey">
          Manage the healthcare locations where this professional is authorised
          to provide services.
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
              No healthcare locations assigned
            </p>

            <p className="mt-1 text-sm text-brand-grey">
              No location assignments have been recorded for this professional.
            </p>
          </div>
        ) : (
          assignments.map((assignment) => {
            const isDeactivating = deactivatingAssignmentId === assignment.id;

            return (
              <div
                key={assignment.id}
                className="rounded-lg border border-border p-4 sm:p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h4 className="font-medium text-foreground">
                      {assignment.location.name}
                    </h4>

                    <p className="mt-1 text-xs text-brand-grey">
                      {assignment.location.slug}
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
                        assignment.location.isActive
                          ? "bg-success-muted text-success"
                          : "bg-warning-muted text-warning"
                      }`}
                    >
                      Location:{" "}
                      {assignment.location.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                </div>

                <div className="mt-4 space-y-2 text-sm text-brand-grey">
                  <p>
                    <span className="font-medium text-foreground">Type:</span>{" "}
                    {formatLocationType(assignment.location.type)}
                  </p>

                  <p>
                    <span className="font-medium text-foreground">
                      Address:
                    </span>{" "}
                    {[
                      assignment.location.addressLine1,
                      assignment.location.addressLine2,
                      assignment.location.city,
                      assignment.location.state,
                      assignment.location.country,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                </div>

                {/* Assignment actions */}
                {canManageLocations && (
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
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
                        disabled={isSubmitting || !assignment.location.isActive}
                        title={
                          !assignment.location.isActive
                            ? "The healthcare location must be active before this assignment can be reactivated."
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
                {canManageLocations && isDeactivating && (
                  <div className="mt-4 rounded-lg border border-danger/30 bg-danger-muted/20 p-4">
                    <h5 className="text-sm font-semibold text-foreground">
                      Deactivate Location Assignment
                    </h5>

                    <p className="mt-1 text-sm text-brand-grey">
                      Provide a reason for deactivating this professional&apos;s
                      location assignment. The assignment record and its
                      associated availability schedules will be preserved.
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
      {canManageLocations && (
        <div className="mt-6 border-t border-border pt-6">
          <h4 className="text-base font-semibold text-foreground">
            Assign a Healthcare Location
          </h4>

          <p className="mt-1 text-sm text-brand-grey">
            Only active healthcare locations are available for new assignments.
          </p>

          {assignableLocations.length === 0 ? (
            <div className="mt-4 rounded-lg border border-dashed border-border p-4">
              <p className="text-sm text-brand-grey">
                There are currently no additional active healthcare locations
                available to assign.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="professional-location"
                  className="mb-1.5 block text-sm font-medium text-foreground"
                >
                  Healthcare Location
                </label>

                <select
                  id="professional-location"
                  value={selectedLocationId}
                  onChange={(event) => {
                    setSelectedLocationId(event.target.value);
                    setFeedback(null);
                  }}
                  disabled={isSubmitting}
                  className={inputClassName}
                >
                  <option value="">Select a healthcare location</option>

                  {assignableLocations.map((location) => (
                    <option key={location.id} value={location.id}>
                      {location.name} — {location.city}, {location.state}
                    </option>
                  ))}
                </select>
              </div>

              {selectedLocationId && (
                <div className="rounded-lg border border-border bg-muted/30 p-3">
                  {(() => {
                    const location = assignableLocations.find(
                      (item) => item.id === selectedLocationId,
                    );

                    if (!location) return null;

                    return (
                      <>
                        <p className="text-sm font-medium text-foreground">
                          {location.name}
                        </p>

                        <p className="mt-1 text-xs text-brand-grey">
                          {formatLocationType(location.type)}
                        </p>

                        <p className="mt-1 text-sm text-brand-grey">
                          {[
                            location.addressLine1,
                            location.city,
                            location.state,
                            location.country,
                          ].join(", ")}
                        </p>
                      </>
                    );
                  })()}
                </div>
              )}

              <button
                type="button"
                onClick={handleCreateAssignment}
                disabled={isSubmitting || !selectedLocationId}
                className={`${buttonClassName} bg-primary text-white hover:bg-primary/90`}
              >
                {isSubmitting ? "Assigning..." : "Assign Location"}
              </button>
            </div>
          )}
        </div>
      )}

      {!canManageLocations && (
        <p className="mt-5 border-t border-border pt-4 text-xs text-brand-grey">
          You have read-only access to this professional&apos;s location
          assignments.
        </p>
      )}
    </section>
  );
}
