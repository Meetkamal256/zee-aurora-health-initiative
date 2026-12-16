"use client";

import Link from "next/link";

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
}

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
}: AvailabilityTableProps) {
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
    <div className="overflow-x-auto rounded-xl border border-border bg-background">
      <table className="w-full min-w-275 text-left text-sm">
        <thead className="border-b border-border bg-muted">
          <tr>
            <th className="px-5 py-4 font-medium text-foreground">
              Professional
            </th>
            <th className="px-5 py-4 font-medium text-foreground">Location</th>
            <th className="px-5 py-4 font-medium text-foreground">
              Appointment Mode
            </th>
            <th className="px-5 py-4 font-medium text-foreground">Day</th>
            <th className="px-5 py-4 font-medium text-foreground">Hours</th>
            <th className="px-5 py-4 font-medium text-foreground">
              Effective Period
            </th>
            <th className="px-5 py-4 font-medium text-foreground">Status</th>
            <th className="px-5 py-4 text-right font-medium text-foreground">
              Actions
            </th>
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
                  {formatTime(record.startTime)} – {formatTime(record.endTime)}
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

                <td className="px-5 py-4 text-right">
                  <Link
                    href={`/admin/availability/${record.id}/edit`}
                    className="font-medium text-primary hover:underline"
                  >
                    Edit
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
