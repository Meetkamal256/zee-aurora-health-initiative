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
  locations: {
    id: string;
    isActive: boolean;
    location: {
      id: string;
      name: string;
      type: string;
      addressLine1: string;
      city: string;
      state: string;
      country: string;
      isActive: boolean;
    };
  }[];
};

type AvailabilityRecord = {
  id: string;
  professionalId: string;
  professionalLocationId: string | null;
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
  professionalLocation: {
    id: string;
    isActive: boolean;
    location: {
      id: string;
      name: string;
      type: string;
      addressLine1: string;
      city: string;
      state: string;
      country: string;
      isActive: boolean;
    };
  } | null;
};

type AvailabilityEditFormProps = {
  availability: AvailabilityRecord;
  professionals: ProfessionalOption[];
};

type ScheduleScope = "GLOBAL" | "LOCATION";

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

  const [scope, setScope] = useState<ScheduleScope>(
    availability.professionalLocationId ? "LOCATION" : "GLOBAL",
  );

  const [professionalLocationId, setProfessionalLocationId] = useState(
    availability.professionalLocationId ?? "",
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
  
  const selectedProfessional = professionals.find(
    (professional) => professional.id === professionalId,
  );
  
  const availableLocations =
    selectedProfessional?.locations.filter(
      (assignment) => assignment.isActive && assignment.location.isActive,
    ) ?? [];
  
  const existingLocation = availability.professionalLocation;
  
  const isKeepingExistingInactiveAssignment =
    professionalId === availability.professionalId &&
    professionalLocationId === availability.professionalLocationId &&
    Boolean(existingLocation) &&
    existingLocation !== null &&
    (!existingLocation.isActive || !existingLocation.location.isActive);
  
  const selectedAssignment =
    selectedProfessional?.locations.find(
      (assignment) => assignment.id === professionalLocationId,
    ) ?? null;
  
  const canUseSelectedLocation =
    Boolean(selectedAssignment) &&
    selectedAssignment!.isActive &&
    selectedAssignment!.location.isActive;
  
  function handleModeChange(value: (typeof appointmentModes)[number]["value"]) {
    setMode(value);
    
    if (value !== "IN_PERSON") {
      setScope("GLOBAL");
      setProfessionalLocationId("");
    }
  }
  
  function handleProfessionalChange(value: string) {
    setProfessionalId(value);
    setScope("GLOBAL");
    setProfessionalLocationId("");
  }
  
  function handleScopeChange(value: ScheduleScope) {
    setScope(value);
    setProfessionalLocationId("");
  }
  
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    
    if (!professionals.length) {
      setError("There are no eligible healthcare professionals available.");
      return;
    }

    if (!professionalId) {
      setError("Please select a healthcare professional.");
      return;
    }

    if (mode === "IN_PERSON" && scope === "LOCATION") {
      if (!professionalLocationId) {
        setError("Please select a healthcare location.");
        return;
      }

      if (!canUseSelectedLocation && !isKeepingExistingInactiveAssignment) {
        setError(
          "The selected healthcare location is no longer available. Please select an active assigned location.",
        );
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const result = await updateAvailability({
        availabilityId: availability.id,
        professionalId,
        professionalLocationId:
          mode === "IN_PERSON" && scope === "LOCATION"
            ? professionalLocationId
            : null,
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
              onChange={(event) => handleProfessionalChange(event.target.value)}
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
              Choose the appointment mode, schedule scope, working day and
              available hours.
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
                  handleModeChange(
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

            {mode === "IN_PERSON" && (
              <div>
                <label htmlFor="scope" className={labelClassName}>
                  Schedule Scope <span className="text-red-500">*</span>
                </label>

                <select
                  id="scope"
                  value={scope}
                  onChange={(event) =>
                    handleScopeChange(event.target.value as ScheduleScope)
                  }
                  className={inputClassName}
                  required
                  disabled={isSubmitting}
                >
                  <option value="GLOBAL">Global</option>
                  <option
                    value="LOCATION"
                    disabled={
                      !availableLocations.length &&
                      !isKeepingExistingInactiveAssignment
                    }
                  >
                    Specific Healthcare Location
                  </option>
                </select>
              </div>
            )}

            {mode === "IN_PERSON" && scope === "LOCATION" && (
              <div className="md:col-span-2">
                <label
                  htmlFor="professionalLocationId"
                  className={labelClassName}
                >
                  Healthcare Location <span className="text-red-500">*</span>
                </label>

                <select
                  id="professionalLocationId"
                  value={professionalLocationId}
                  onChange={(event) =>
                    setProfessionalLocationId(event.target.value)
                  }
                  className={inputClassName}
                  required
                  disabled={isSubmitting}
                >
                  <option value="">Select a healthcare location</option>

                  {existingLocation && isKeepingExistingInactiveAssignment && (
                    <option value={existingLocation.id}>
                      {existingLocation.location.name} —{" "}
                      {existingLocation.location.city},{" "}
                      {existingLocation.location.state} (Inactive)
                    </option>
                  )}

                  {availableLocations.map((assignment) => (
                    <option key={assignment.id} value={assignment.id}>
                      {assignment.location.name} — {assignment.location.city},{" "}
                      {assignment.location.state}
                    </option>
                  ))}
                </select>

                {isKeepingExistingInactiveAssignment && (
                  <p className="mt-2 text-xs text-brand-grey">
                    This schedule is associated with an inactive assignment or
                    location. You can keep this association or select another
                    active location.
                  </p>
                )}
              </div>
            )}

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

          {mode !== "IN_PERSON" && (
            <p className="rounded-lg border border-border bg-muted p-3 text-sm text-brand-grey">
              {mode === "HOME_VISIT"
                ? "Home Visit availability is global because appointments take place at patients' locations."
                : "Virtual availability is global because appointments do not require a physical healthcare location."}
            </p>
          )}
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
