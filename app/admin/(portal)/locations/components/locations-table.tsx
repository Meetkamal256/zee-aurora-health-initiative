"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FiEdit2, FiEye, FiMapPin } from "react-icons/fi";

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
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  async function handleStatusChange(
    locationId: string,
    action: "ACTIVATE" | "DEACTIVATE",
  ) {
    let reason: string | undefined;

    if (action === "DEACTIVATE") {
      const enteredReason = window.prompt(
        "Please provide a reason for deactivating this location:",
      );

      if (enteredReason === null) {
        return;
      }

      reason = enteredReason.trim();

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
    }

    setProcessingLocationId(locationId);
    setFeedback(null);

    try {
      const result = await updateLocationStatus(locationId, action, reason);

      setFeedback({
        type: result.success ? "success" : "error",
        message: result.message,
      });

      if (result.success) {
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
              ? "border-green-200 bg-green-50 text-green-700"
              : "border-red-200 bg-red-50 text-red-700"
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
                          ? "bg-green-100 text-green-700"
                          : "bg-gray-100 text-gray-600"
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
                          onClick={() =>
                            handleStatusChange(
                              location.id,
                              location.isActive ? "DEACTIVATE" : "ACTIVATE",
                            )
                          }
                          className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                            location.isActive
                              ? "border border-red-200 text-red-600 hover:bg-red-50"
                              : "border border-green-200 text-green-700 hover:bg-green-50"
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
    </div>
  );
}
