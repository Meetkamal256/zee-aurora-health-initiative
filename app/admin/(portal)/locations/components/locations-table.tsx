"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FiEdit2, FiEye, FiMapPin, FiX } from "react-icons/fi";

import { updateLocationStatus } from "../actions/update-location-status";

type HealthcareLocation = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  type: "CLINIC" | "HOSPITAL" | "HEALTHCARE_CENTRE" | "OTHER";
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  country: string;
  postalCode: string | null;
  phone: string | null;
  email: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  _count: {
    professionals: number;
    appointments: number;
    trainingSessions: number;
  };
};

interface LocationsTableProps {
  locations: HealthcareLocation[];
  canEditLocations: boolean;
  canManageLocationStatus: boolean;
}

const locationTypeLabels: Record<HealthcareLocation["type"], string> = {
  CLINIC: "Clinic",
  HOSPITAL: "Hospital",
  HEALTHCARE_CENTRE: "Healthcare Centre",
  OTHER: "Other",
};

export default function LocationsTable({
  locations,
  canEditLocations,
  canManageLocationStatus,
}: LocationsTableProps) {
  const router = useRouter();

  const [processingLocationId, setProcessingLocationId] = useState<
    string | null
  >(null);

  const [deactivatingLocation, setDeactivatingLocation] =
    useState<HealthcareLocation | null>(null);

  const [deactivationReason, setDeactivationReason] = useState("");

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  async function handleStatusChange(
    locationId: string,
    action: "ACTIVATE" | "DEACTIVATE",
    reason?: string,
  ) {
    setProcessingLocationId(locationId);
    setFeedback(null);

    try {
      const result = await updateLocationStatus(locationId, action, reason);

      setFeedback({
        type: result.success ? "success" : "error",
        message: result.message,
      });

      if (result.success) {
        setDeactivatingLocation(null);
        setDeactivationReason("");
        router.refresh();
      }
    } catch {
      setFeedback({
        type: "error",
        message: "Unable to update the location status. Please try again.",
      });
    } finally {
      setProcessingLocationId(null);
    }
  }

  function handleDeactivate() {
    const reason = deactivationReason.trim();

    if (!reason) {
      setFeedback({
        type: "error",
        message: "A reason is required to deactivate a location.",
      });
      return;
    }

    if (reason.length > 2000) {
      setFeedback({
        type: "error",
        message: "The reason must not exceed 2,000 characters.",
      });
      return;
    }

    if (!deactivatingLocation) return;

    void handleStatusChange(deactivatingLocation.id, "DEACTIVATE", reason);
  }

  function closeDeactivationModal() {
    if (processingLocationId) return;

    setDeactivatingLocation(null);
    setDeactivationReason("");
    setFeedback(null);
  }

  if (locations.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-background px-6 py-12 text-center">
        <FiMapPin className="mx-auto h-10 w-10 text-brand-grey" />

        <h3 className="mt-4 text-lg font-semibold text-foreground">
          No healthcare locations found
        </h3>

        <p className="mt-2 text-sm text-brand-grey">
          There are no locations matching your current filters.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Feedback */}
      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className={`rounded-lg border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-success/30 bg-success-muted text-success"
              : "border-danger/30 bg-danger-muted text-danger"
          }`}
        >
          {feedback.message}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-border bg-background">
        <table className="w-full min-w-262.5 text-left text-sm">
          <thead className="border-b border-border bg-muted">
            <tr>
              <th className="px-5 py-4 font-semibold text-foreground">
                Location
              </th>

              <th className="px-5 py-4 font-semibold text-foreground">Type</th>

              <th className="px-5 py-4 font-semibold text-foreground">
                Address
              </th>

              <th className="px-5 py-4 font-semibold text-foreground">
                Professionals
              </th>

              <th className="px-5 py-4 font-semibold text-foreground">
                Appointments
              </th>

              <th className="px-5 py-4 font-semibold text-foreground">
                Status
              </th>

              <th className="px-5 py-4 text-right font-semibold text-foreground">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-border">
            {locations.map((location) => {
              const isProcessing = processingLocationId === location.id;

              return (
                <tr
                  key={location.id}
                  className="transition-colors hover:bg-muted/50"
                >
                  <td className="px-5 py-4">
                    <p className="font-medium text-foreground">
                      {location.name}
                    </p>

                    <p className="mt-1 text-xs text-brand-grey">
                      {location.slug}
                    </p>
                  </td>

                  <td className="px-5 py-4 text-brand-grey">
                    {locationTypeLabels[location.type]}
                  </td>

                  <td className="px-5 py-4">
                    <p className="text-foreground">{location.addressLine1}</p>

                    <p className="mt-1 text-xs text-brand-grey">
                      {[location.city, location.state, location.country]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                  </td>

                  <td className="px-5 py-4 text-foreground">
                    {location._count.professionals}
                  </td>

                  <td className="px-5 py-4 text-foreground">
                    {location._count.appointments}
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                        location.isActive
                          ? "bg-success-muted text-success"
                          : "bg-muted text-brand-grey"
                      }`}
                    >
                      {location.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          router.push(`/admin/locations/${location.id}`)
                        }
                        title="View location"
                        aria-label={`View ${location.name}`}
                        className="rounded-lg border border-border p-2 text-brand-grey transition-colors hover:bg-muted hover:text-primary"
                      >
                        <FiEye className="h-4 w-4" />
                      </button>

                      {canEditLocations && (
                        <button
                          type="button"
                          onClick={() =>
                            router.push(`/admin/locations/${location.id}/edit`)
                          }
                          title="Edit location"
                          aria-label={`Edit ${location.name}`}
                          className="rounded-lg border border-border p-2 text-brand-grey transition-colors hover:bg-muted hover:text-primary"
                        >
                          <FiEdit2 className="h-4 w-4" />
                        </button>
                      )}

                      {canManageLocationStatus && (
                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() => {
                            if (location.isActive) {
                              setDeactivatingLocation(location);
                              setDeactivationReason("");
                              setFeedback(null);
                            } else {
                              void handleStatusChange(location.id, "ACTIVATE");
                            }
                          }}
                          className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                            location.isActive
                              ? "border border-danger/30 text-danger hover:bg-danger-muted"
                              : "border border-success/30 text-success hover:bg-success-muted"
                          }`}
                        >
                          {isProcessing
                            ? "Updating..."
                            : location.isActive
                              ? "Deactivate"
                              : "Activate"}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Deactivation confirmation modal */}
      {deactivatingLocation && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeDeactivationModal();
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="deactivate-location-title"
            aria-describedby="deactivate-location-description"
            className="w-full max-w-md rounded-xl border border-border bg-background p-5 shadow-xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3
                  id="deactivate-location-title"
                  className="text-lg font-semibold text-foreground"
                >
                  Deactivate Healthcare Location
                </h3>

                <p
                  id="deactivate-location-description"
                  className="mt-1 text-sm text-brand-grey"
                >
                  You are about to deactivate this healthcare location.
                </p>
              </div>

              <button
                type="button"
                onClick={closeDeactivationModal}
                disabled={Boolean(processingLocationId)}
                aria-label="Close dialog"
                className="rounded-lg p-2 text-brand-grey transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 rounded-lg border border-border bg-muted/30 p-3">
              <p className="text-sm font-medium text-foreground">
                {deactivatingLocation.name}
              </p>

              <p className="mt-1 text-xs text-brand-grey">
                {deactivatingLocation.addressLine1}, {deactivatingLocation.city}
                , {deactivatingLocation.state}
              </p>
            </div>

            <div className="mt-5">
              <label
                htmlFor="location-deactivation-reason"
                className="mb-1.5 block text-sm font-medium text-foreground"
              >
                Reason for deactivation
                <span className="ml-1 text-danger">*</span>
              </label>

              <textarea
                id="location-deactivation-reason"
                value={deactivationReason}
                onChange={(event) => setDeactivationReason(event.target.value)}
                rows={4}
                maxLength={2000}
                disabled={Boolean(processingLocationId)}
                placeholder="Enter the reason for deactivating this location..."
                className="w-full resize-y rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
              />

              <p className="mt-1 text-right text-xs text-brand-grey">
                {deactivationReason.length}/2000 characters
              </p>
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={closeDeactivationModal}
                disabled={Boolean(processingLocationId)}
                className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDeactivate}
                disabled={
                  Boolean(processingLocationId) || !deactivationReason.trim()
                }
                className="rounded-lg bg-danger px-4 py-2.5 text-sm font-medium text-white transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {processingLocationId === deactivatingLocation.id
                  ? "Deactivating..."
                  : "Confirm Deactivation"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
