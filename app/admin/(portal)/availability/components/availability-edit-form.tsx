"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { FiArrowLeft, FiSave } from "react-icons/fi";

import { updateAvailability } from "../actions/update-availability";

type ProfessionalOption = {
  id: string;
  firstName: string;
  lastName: string;
  jobTitle: string;
  specialty: string | null;
};

type AvailabilityRecord = {
  id: string;
  professionalId: string;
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
};

type AvailabilityEditFormProps = {
  availability: AvailabilityRecord;
  professionals: ProfessionalOption[];
};

const appointmentModes = [
  { value: "IN_PERSON", label: "In Person" },
  { value: "HOME_VISIT", label: "Home Visit" },
  { value: "VIRTUAL", label: "Virtual" },
] as const;

const daysOfWeek = [
  { value: "MONDAY", label: "Monday" },
  { value: "TUESDAY", label: "Tuesday" },
  { value: "WEDNESDAY", label: "Wednesday" },
  { value: "THURSDAY", label: "Thursday" },
  { value: "FRIDAY", label: "Friday" },
  { value: "SATURDAY", label: "Saturday" },
  { value: "SUNDAY", label: "Sunday" },
] as const;

function formatTime(value: Date) {
  const date = new Date(value);

  const hours = String(date.getUTCHours()).padStart(2, "0");
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");

  return `${hours}:${minutes}`;
}

function formatDate(value: Date | null) {
  if (!value) return "";

  const date = new Date(value);

  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function AvailabilityEditForm({
  availability,
  professionals,
}: AvailabilityEditFormProps) {
  const router = useRouter();

  const [professionalId, setProfessionalId] = useState(
    availability.professionalId,
  );

  const [mode, setMode] = useState<(typeof appointmentModes)[number]["value"]>(
    availability.mode,
  );

  const [dayOfWeek, setDayOfWeek] = useState<
    (typeof daysOfWeek)[number]["value"]
  >(availability.dayOfWeek);

  const [startTime, setStartTime] = useState(
    formatTime(availability.startTime),
  );

  const [endTime, setEndTime] = useState(formatTime(availability.endTime));

  const [effectiveFrom, setEffectiveFrom] = useState(
    formatDate(availability.effectiveFrom),
  );

  const [effectiveUntil, setEffectiveUntil] = useState(
    formatDate(availability.effectiveUntil),
  );

  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    
    if (!professionals.length) {
      setError("There are no eligible healthcare professionals available.");
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await updateAvailability({
        availabilityId: availability.id,
        professionalId,
        mode,
        dayOfWeek,
        startTime,
        endTime,
        effectiveFrom: effectiveFrom || null,
        effectiveUntil: effectiveUntil || null,
      });

      if (!result.success) {
        setError(result.message);
        return;
      }

      router.push("/admin/availability");
      router.refresh();
    } catch (submitError) {
      console.error("Failed to update availability:", submitError);

      setError(
        "Something went wrong while updating the schedule. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const inputClassName =
    "mt-2 w-full rounded-lg border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10";

  const labelClassName = "text-sm font-medium text-foreground";

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => router.push("/admin/availability")}
        className="inline-flex items-center gap-2 text-sm font-medium text-brand-grey transition hover:text-primary"
      >
        <FiArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Availability
      </button>

      <div>
        <h2 className="text-xl font-semibold text-foreground">
          Edit Availability Schedule
        </h2>

        <p className="mt-1 text-sm text-brand-grey">
          Update the working hours and appointment availability for this
          healthcare professional.
        </p>
      </div>

      <div className="rounded-lg border border-border bg-muted p-4">
        <p className="text-sm text-brand-grey">Current schedule status</p>

        <span
          className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
            availability.isActive
              ? "bg-green-100 text-green-700"
              : "bg-background text-brand-grey"
          }`}
        >
          {availability.isActive ? "Active" : "Inactive"}
        </span>

        <p className="mt-2 text-xs text-brand-grey">
          Editing this schedule will not change its current status.
        </p>
      </div>

      {!professionals.length && (
        <div
          className="rounded-lg border border-border bg-muted p-4 text-sm text-brand-grey"
          role="status"
        >
          No approved and active healthcare professionals are currently
          available for scheduling.
        </div>
      )}

      {error && (
        <div
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          role="alert"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        <section className="space-y-5">
          <div>
            <h3 className="text-base font-semibold text-foreground">
              Healthcare Professional
            </h3>

            <p className="mt-1 text-sm text-brand-grey">
              Select the professional whose availability you want to manage.
            </p>
          </div>

          <div>
            <label htmlFor="professionalId" className={labelClassName}>
              Healthcare Professional <span className="text-red-500">*</span>
            </label>

            <select
              id="professionalId"
              value={professionalId}
              onChange={(event) => setProfessionalId(event.target.value)}
              className={inputClassName}
              required
              disabled={!professionals.length || isSubmitting}
            >
              <option value="">Select a professional</option>

              {professionals.map((professional) => (
                <option key={professional.id} value={professional.id}>
                  {professional.firstName} {professional.lastName} —{" "}
                  {professional.jobTitle}
                  {professional.specialty ? ` (${professional.specialty})` : ""}
                </option>
              ))}
            </select>
          </div>
        </section>

        <div className="border-t border-border" />

        <section className="space-y-5">
          <div>
            <h3 className="text-base font-semibold text-foreground">
              Schedule Configuration
            </h3>

            <p className="mt-1 text-sm text-brand-grey">
              Choose the appointment mode, working day and available hours.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="mode" className={labelClassName}>
                Appointment Mode <span className="text-red-500">*</span>
              </label>

              <select
                id="mode"
                value={mode}
                onChange={(event) =>
                  setMode(
                    event.target
                      .value as (typeof appointmentModes)[number]["value"],
                  )
                }
                className={inputClassName}
                required
                disabled={isSubmitting}
              >
                {appointmentModes.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="dayOfWeek" className={labelClassName}>
                Day of Week <span className="text-red-500">*</span>
              </label>

              <select
                id="dayOfWeek"
                value={dayOfWeek}
                onChange={(event) =>
                  setDayOfWeek(
                    event.target.value as (typeof daysOfWeek)[number]["value"],
                  )
                }
                className={inputClassName}
                required
                disabled={isSubmitting}
              >
                {daysOfWeek.map((day) => (
                  <option key={day.value} value={day.value}>
                    {day.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="startTime" className={labelClassName}>
                Start Time <span className="text-red-500">*</span>
              </label>

              <input
                id="startTime"
                type="time"
                value={startTime}
                onChange={(event) => setStartTime(event.target.value)}
                className={inputClassName}
                required
                disabled={isSubmitting}
              />
            </div>

            <div>
              <label htmlFor="endTime" className={labelClassName}>
                End Time <span className="text-red-500">*</span>
              </label>

              <input
                id="endTime"
                type="time"
                value={endTime}
                onChange={(event) => setEndTime(event.target.value)}
                className={inputClassName}
                required
                disabled={isSubmitting}
              />
            </div>
          </div>
        </section>

        <div className="border-t border-border" />

        <section className="space-y-5">
          <div>
            <h3 className="text-base font-semibold text-foreground">
              Effective Period
              <span className="ml-2 text-xs font-normal text-brand-grey">
                Optional
              </span>
            </h3>

            <p className="mt-1 text-sm text-brand-grey">
              Define when this schedule should apply. Leave both dates empty for
              an ongoing schedule.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="effectiveFrom" className={labelClassName}>
                Effective From
              </label>

              <input
                id="effectiveFrom"
                type="date"
                value={effectiveFrom}
                onChange={(event) => setEffectiveFrom(event.target.value)}
                className={inputClassName}
                max={effectiveUntil || undefined}
                disabled={isSubmitting}
              />
            </div>

            <div>
              <label htmlFor="effectiveUntil" className={labelClassName}>
                Effective Until
              </label>

              <input
                id="effectiveUntil"
                type="date"
                value={effectiveUntil}
                onChange={(event) => setEffectiveUntil(event.target.value)}
                className={inputClassName}
                min={effectiveFrom || undefined}
                disabled={isSubmitting}
              />
            </div>
          </div>
        </section>

        <div className="flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => router.push("/admin/availability")}
            disabled={isSubmitting}
            className="rounded-lg border border-border px-5 py-3 text-sm font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isSubmitting || !professionals.length}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-medium text-white transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-60"
          >
            <FiSave className="h-4 w-4" aria-hidden="true" />
            {isSubmitting ? "Saving Changes..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
