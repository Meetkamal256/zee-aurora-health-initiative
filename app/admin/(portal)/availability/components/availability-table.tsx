"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  FiAlertCircle,
  FiAlertTriangle,
  FiCheckCircle,
  FiPower,
  FiX,
} from "react-icons/fi";

import { activateAvailability } from "../actions/activate-availability";
import { deactivateAvailability } from "../actions/deactivate-availability";

type AvailabilityRecord = {
  id: string;
  mode: "IN_PERSON" | "HOME_VISIT" | "VIRTUAL";
  dayOfWeek:
    | "MONDAY"
    | "TUESDAY"
    | "WEDNESDAY"
    | "THURSDAY"
    | "FRIDAY"
    | "SATURDAY"
    | "SUNDAY";
  startTime: Date;
  endTime: Date;
  effectiveFrom: Date | null;
  effectiveUntil: Date | null;
  isActive: boolean;
  professional: {
    id: string;
    firstName: string;
    lastName: string;
    jobTitle: string;
    specialty: string | null;
    operationalStatus: "ACTIVE" | "INACTIVE";
    profileStatus: "PENDING" | "APPROVED" | "REJECTED";
  };
  professionalLocation: {
    id: string;
    isActive: boolean;
    location: {
      id: string;
      name: string;
      type: string;
      city: string;
      state: string;
      country: string;
      isActive: boolean;
    };
  } | null;
};

interface AvailabilityTableProps {
  availability: AvailabilityRecord[];
  canUpdate: boolean;
  canDeactivate: boolean;
}

type Feedback = {
  type: "success" | "error";
  message: string;
};

const dayLabels: Record<AvailabilityRecord["dayOfWeek"], string> = {
  MONDAY: "Monday",
  TUESDAY: "Tuesday",
  WEDNESDAY: "Wednesday",
  THURSDAY: "Thursday",
  FRIDAY: "Friday",
  SATURDAY: "Saturday",
  SUNDAY: "Sunday",
};

const modeLabels: Record<AvailabilityRecord["mode"], string> = {
  IN_PERSON: "In-person",
  HOME_VISIT: "Home Visit",
  VIRTUAL: "Virtual",
};

function formatTime(value: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "UTC",
  }).format(new Date(value));
}

function formatDate(value: Date | null) {
  if (!value) return null;

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}

export default function AvailabilityTable({
  availability,
  canUpdate,
  canDeactivate,
}: AvailabilityTableProps) {
  const [selectedSchedule, setSelectedSchedule] =
    useState<AvailabilityRecord | null>(null);

  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const isActivating = selectedSchedule ? !selectedSchedule.isActive : false;

  function handleStatusChange() {
    if (!selectedSchedule) return;

    if (selectedSchedule.isActive ? !canDeactivate : !canUpdate) {
      return;
    }

    const scheduleId = selectedSchedule.id;
    const shouldActivate = !selectedSchedule.isActive;

    startTransition(async () => {
      try {
        const result = shouldActivate
          ? await activateAvailability(scheduleId)
          : await deactivateAvailability(scheduleId);

        if (!result.success) {
          setFeedback({
            type: "error",
            message: result.message,
          });
          return;
        }

        setSelectedSchedule(null);

        setFeedback({
          type: "success",
          message: result.message,
        });

        router.refresh();
      } catch (error) {
        console.error("Failed to update availability status:", error);

        setFeedback({
          type: "error",
          message: "Something went wrong. Please try again.",
        });
      }
    });
  }

  if (availability.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-background px-6 py-12 text-center">
        <h3 className="text-lg font-semibold text-foreground">
          No availability schedules found
        </h3>

        <p className="mt-2 text-sm text-brand-grey">
          No schedules have been created yet, or no schedules match your current
          filters.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-4">
        {feedback && (
          <div
            role={feedback.type === "error" ? "alert" : "status"}
            className={`flex items-start justify-between gap-4 rounded-lg border p-4 text-sm ${
              feedback.type === "success"
                ? "border-green-200 bg-green-50 text-green-700"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            <div className="flex items-start gap-2">
              {feedback.type === "success" ? (
                <FiCheckCircle className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              )}

              <p>{feedback.message}</p>
            </div>

            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="shrink-0 transition hover:opacity-70"
              aria-label="Dismiss notification"
            >
              <FiX className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="overflow-x-auto rounded-xl border border-border bg-background">
          <table className="w-full min-w-275 text-left text-sm">
            <thead className="border-b border-border bg-muted">
              <tr>
                <th className="px-5 py-4 font-medium text-foreground">
                  Professional
                </th>

                <th className="px-5 py-4 font-medium text-foreground">
                  Location
                </th>

                <th className="px-5 py-4 font-medium text-foreground">
                  Appointment Mode
                </th>

                <th className="px-5 py-4 font-medium text-foreground">Day</th>

                <th className="px-5 py-4 font-medium text-foreground">Hours</th>

                <th className="px-5 py-4 font-medium text-foreground">
                  Effective Period
                </th>

                <th className="px-5 py-4 font-medium text-foreground">
                  Status
                </th>

                {(canUpdate || canDeactivate) && (
                  <th className="px-5 py-4 text-right font-medium text-foreground">
                    Actions
                  </th>
                )}
              </tr>
            </thead>

            <tbody className="divide-y divide-border">
              {availability.map((record) => {
                const effectiveFrom = formatDate(record.effectiveFrom);
                const effectiveUntil = formatDate(record.effectiveUntil);

                return (
                  <tr
                    key={record.id}
                    className="transition-colors hover:bg-muted/50"
                  >
                    <td className="px-5 py-4">
                      <div>
                        <p className="font-medium text-foreground">
                          {record.professional.firstName}{" "}
                          {record.professional.lastName}
                        </p>

                        <p className="mt-1 text-xs text-brand-grey">
                          {record.professional.jobTitle}
                        </p>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-brand-grey">
                      {record.professionalLocation ? (
                        <div>
                          <p className="font-medium text-foreground">
                            {record.professionalLocation.location.name}
                          </p>

                          <p className="mt-1 text-xs text-brand-grey">
                            {record.professionalLocation.location.city},{" "}
                            {record.professionalLocation.location.state}
                          </p>

                          {!record.professionalLocation.isActive ||
                          !record.professionalLocation.location.isActive ? (
                            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-orange-100 px-2 py-1 text-xs font-medium text-orange-700">
                              <FiAlertTriangle
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                              Location unavailable
                            </span>
                          ) : null}
                        </div>
                      ) : (
                        "Global"
                      )}
                    </td>

                    <td className="px-5 py-4 text-brand-grey">
                      {modeLabels[record.mode]}
                    </td>

                    <td className="px-5 py-4 text-brand-grey">
                      {dayLabels[record.dayOfWeek]}
                    </td>

                    <td className="px-5 py-4 text-brand-grey">
                      {formatTime(record.startTime)} –{" "}
                      {formatTime(record.endTime)}
                    </td>

                    <td className="px-5 py-4 text-brand-grey">
                      {effectiveFrom || effectiveUntil ? (
                        <div>
                          <p>{effectiveFrom || "No start date"}</p>
                          <p className="mt-1 text-xs">
                            to {effectiveUntil || "No end date"}
                          </p>
                        </div>
                      ) : (
                        "Ongoing"
                      )}
                    </td>
                    
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                          record.isActive
                            ? "bg-green-100 text-green-700"
                            : "bg-muted text-brand-grey"
                        }`}
                      >
                        {record.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    {(canUpdate || canDeactivate) && (
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-3">
                          {canUpdate && (
                            <Link
                              href={`/admin/availability/${record.id}/edit`}
                              className="rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground transition-colors hover:border-primary hover:bg-muted"
                            >
                              Edit
                            </Link>
                          )}

                          {(record.isActive ? canDeactivate : canUpdate) && (
                            <button
                              type="button"
                              onClick={() => {
                                setFeedback(null);
                                setSelectedSchedule(record);
                              }}
                              disabled={isPending}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-brand-grey transition hover:border-secondary hover:bg-secondary/10 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <FiPower
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />

                              {record.isActive ? "Deactivate" : "Activate"}
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {selectedSchedule && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isPending) {
              setSelectedSchedule(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="availability-status-title"
            aria-describedby="availability-status-description"
            className="w-full max-w-md rounded-xl border border-border bg-background p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-orange-100 text-secondary">
                  <FiAlertTriangle className="h-5 w-5" />
                </div>

                <div>
                  <h3
                    id="availability-status-title"
                    className="text-lg font-semibold text-foreground"
                  >
                    {isActivating ? "Activate Schedule" : "Deactivate Schedule"}
                  </h3>

                  <p className="mt-1 text-sm text-brand-grey">
                    Please confirm this action.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedSchedule(null)}
                disabled={isPending}
                className="rounded-lg p-1 text-brand-grey transition hover:bg-muted hover:text-foreground disabled:opacity-50"
                aria-label="Close confirmation"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>

            <p
              id="availability-status-description"
              className="mt-5 text-sm leading-6 text-brand-grey"
            >
              Are you sure you want to{" "}
              {isActivating ? "activate" : "deactivate"} the availability
              schedule for{" "}
              <span className="font-semibold text-foreground">
                {selectedSchedule.professional.firstName}{" "}
                {selectedSchedule.professional.lastName}
              </span>
              ?
            </p>

            {isActivating ? (
              <p className="mt-3 text-sm text-brand-grey">
                The schedule will become available for future appointment
                scheduling, provided it passes the activation checks.
              </p>
            ) : (
              <p className="mt-3 text-sm text-brand-grey">
                The schedule will no longer be available for future scheduling.
                This does not delete the schedule or cancel existing
                appointments.
              </p>
            )}

            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setSelectedSchedule(null)}
                disabled={isPending}
                className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleStatusChange}
                disabled={isPending}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-secondary px-4 py-2.5 text-sm font-medium text-white transition hover:bg-primary disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FiPower className="h-4 w-4" aria-hidden="true" />

                {isPending
                  ? isActivating
                    ? "Activating..."
                    : "Deactivating..."
                  : isActivating
                    ? "Confirm Activation"
                    : "Confirm Deactivation"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
