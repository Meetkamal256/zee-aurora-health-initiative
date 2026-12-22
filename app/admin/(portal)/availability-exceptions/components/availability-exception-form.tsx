"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type ExceptionScope = "ORGANISATION" | "LOCATION" | "PROFESSIONAL";

type ExceptionType =
  | "ANNUAL_LEAVE"
  | "SICK_LEAVE"
  | "TRAINING"
  | "PERSONAL"
  | "ORGANISATION_CLOSURE"
  | "OTHER";

type ProfessionalOption = {
  id: string;
  firstName: string;
  lastName: string;
  jobTitle: string;
  specialty: string | null;
  locations: {
    id: string;
    location: {
      id: string;
      name: string;
      type: string;
      city: string;
      state: string;
      country: string;
    };
  }[];
};

type LocationOption = {
  id: string;
  name: string;
  type: string;
  city: string;
  state: string;
  country: string;
};

export type CreateAvailabilityExceptionInput = {
  scope: ExceptionScope;
  type: ExceptionType;
  professionalId: string | null;
  locationId: string | null;
  isAllDay: boolean;
  startDate: string;
  endDate: string;
  startTime: string | null;
  endTime: string | null;
  notes: string;
};

export type UpdateAvailabilityExceptionFormInput = {
  exceptionId: string;
  type: ExceptionType;
  isAllDay: boolean;
  startDate: string;
  endDate: string;
  startTime: string | null;
  endTime: string | null;
  notes: string;
};

type AvailabilityExceptionFormResult = {
  success: boolean;
  message: string;
};

type AvailabilityExceptionInitialValues = {
  exceptionId: string;
  scope: ExceptionScope;
  type: ExceptionType;
  professionalId: string | null;
  professionalName: string | null;
  locationId: string | null;
  locationName: string | null;
  locationAddress: string | null;
  isAllDay: boolean;
  startAt: Date | string;
  endAt: Date | string;
  notes: string | null;
};

type AvailabilityExceptionFormProps = {
  professionals: ProfessionalOption[];
  locations: LocationOption[];
  onSubmit?: (
    input: CreateAvailabilityExceptionInput,
  ) => Promise<AvailabilityExceptionFormResult>;
  onUpdate?: (
    input: UpdateAvailabilityExceptionFormInput,
  ) => Promise<AvailabilityExceptionFormResult>;
  initialValues?: AvailabilityExceptionInitialValues;
};

const exceptionTypes = [
  { value: "ANNUAL_LEAVE", label: "Annual Leave" },
  { value: "SICK_LEAVE", label: "Sick Leave" },
  { value: "TRAINING", label: "Training" },
  { value: "PERSONAL", label: "Personal Time" },
  { value: "ORGANISATION_CLOSURE", label: "Organisation Closure" },
  { value: "OTHER", label: "Other" },
] as const;

const scopes = [
  {
    value: "ORGANISATION",
    label: "Organisation-wide",
    description: "Applies across the organisation.",
  },
  {
    value: "LOCATION",
    label: "Location-wide",
    description: "Applies to everyone at one healthcare location.",
  },
  {
    value: "PROFESSIONAL",
    label: "Professional-specific",
    description: "Applies to one healthcare professional.",
  },
] as const;

function getLagosDate(value: Date | string): string {
  const date = new Date(value);
  
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;
  
  return `${year}-${month}-${day}`;
}

function getLagosTime(value: Date | string): string {
  const date = new Date(value);
  
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Lagos",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  
  const hour = parts.find((part) => part.type === "hour")?.value;
  const minute = parts.find((part) => part.type === "minute")?.value;
  
  return `${hour}:${minute}`;
}

function subtractOneDay(date: string): string {
  const result = new Date(`${date}T00:00:00.000Z`);
  
  result.setUTCDate(result.getUTCDate() - 1);
  
  return result.toISOString().slice(0, 10);
}

function getInitialDateValues(
  initialValues?: AvailabilityExceptionInitialValues,
) {
  if (!initialValues) {
    return {
      startDate: "",
      endDate: "",
      startTime: "",
      endTime: "",
    };
  }
  
  const startDate = getLagosDate(initialValues.startAt);
  const storedEndDate = getLagosDate(initialValues.endAt);
  
  return {
    startDate,
    endDate: initialValues.isAllDay
      ? subtractOneDay(storedEndDate)
      : storedEndDate,
    startTime: initialValues.isAllDay
      ? ""
      : getLagosTime(initialValues.startAt),
    endTime: initialValues.isAllDay ? "" : getLagosTime(initialValues.endAt),
  };
}

export default function AvailabilityExceptionForm({
  professionals,
  locations,
  onSubmit,
  onUpdate,
  initialValues,
}: AvailabilityExceptionFormProps) {
  const router = useRouter();
  
  const isEditMode = Boolean(initialValues);
  
  const initialDates = getInitialDateValues(initialValues);
  
  const [scope, setScope] = useState<ExceptionScope>(
    initialValues?.scope ?? "ORGANISATION",
  );
  
  const [type, setType] = useState<ExceptionType>(
    initialValues?.type ?? "OTHER",
  );
  
  const [professionalId, setProfessionalId] = useState(
    initialValues?.professionalId ?? "",
  );
  
  const [locationId, setLocationId] = useState(initialValues?.locationId ?? "");
  
  const [isAllDay, setIsAllDay] = useState(initialValues?.isAllDay ?? true);
  
  const [startDate, setStartDate] = useState(initialDates.startDate);
  const [endDate, setEndDate] = useState(initialDates.endDate);
  const [startTime, setStartTime] = useState(initialDates.startTime);
  const [endTime, setEndTime] = useState(initialDates.endTime);
  const [notes, setNotes] = useState(initialValues?.notes ?? "");
  
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const selectedProfessional = professionals.find(
    (professional) => professional.id === professionalId,
  );
  
  const professionalLocations =
    selectedProfessional?.locations.map((assignment) => assignment.location) ??
    [];
  
  const availableLocations =
    scope === "PROFESSIONAL" ? professionalLocations : locations;
  
  const selectedScope = scopes.find((option) => option.value === scope);
  
  function handleScopeChange(value: ExceptionScope) {
    setScope(value);
    setProfessionalId("");
    setLocationId("");
    setError("");
  }
  
  function handleProfessionalChange(value: string) {
    setProfessionalId(value);
    setLocationId("");
    setError("");
  }
  
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    
    if (!startDate || !endDate) {
      setError("Please provide both the start date and end date.");
      return;
    }
    
    if (endDate < startDate) {
      setError("The end date cannot be earlier than the start date.");
      return;
    }
    
    if (!isAllDay) {
      if (!startTime || !endTime) {
        setError("Please provide both the start time and end time.");
        return;
      }
      
      const start = `${startDate}T${startTime}`;
      const end = `${endDate}T${endTime}`;
      
      if (end <= start) {
        setError("The end date and time must be later than the start.");
        return;
      }
    }
    
    if (!isEditMode) {
      if (scope === "LOCATION" && !locationId) {
        setError("Please select a healthcare location.");
        return;
      }
      
      if (scope === "PROFESSIONAL" && !professionalId) {
        setError("Please select a healthcare professional.");
        return;
      }
      
      if (
        scope === "PROFESSIONAL" &&
        locationId &&
        !professionalLocations.some((location) => location.id === locationId)
      ) {
        setError(
          "The selected location is not an active assignment for this professional.",
        );
        return;
      }
      
      if (!onSubmit) {
        setError("The create action is not available.");
        return;
      }
    } else if (!onUpdate) {
      setError("The update action is not available.");
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const commonValues = {
        type,
        isAllDay,
        startDate,
        endDate,
        startTime: isAllDay ? null : startTime,
        endTime: isAllDay ? null : endTime,
        notes: notes.trim(),
      };
      
      const result = isEditMode
        ? await onUpdate!({
            exceptionId: initialValues!.exceptionId,
            ...commonValues,
          })
        : await onSubmit!({
            scope,
            professionalId: scope === "PROFESSIONAL" ? professionalId : null,
            locationId:
              scope === "LOCATION" || scope === "PROFESSIONAL"
                ? locationId || null
                : null,
            ...commonValues,
          });
      
      if (!result.success) {
        setError(result.message);
        return;
      }
      
      if (isEditMode) {
        router.push(
          `/admin/availability-exceptions/${initialValues!.exceptionId}`,
        );
      } else {
        router.push("/admin/availability-exceptions");
      }
      
      router.refresh();
    } catch (submitError) {
      console.error(
        `Failed to ${isEditMode ? "update" : "create"} availability exception:`,
        submitError,
      );
      
      setError(
        `Something went wrong while ${
          isEditMode ? "updating" : "creating"
        } the exception. Please try again.`,
      );
    } finally {
      setIsSubmitting(false);
    }
  }
  
  const inputClassName =
    "w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

  const labelClassName = "mb-1.5 block text-sm font-medium text-foreground";

  const readOnlyValueClassName =
    "rounded-lg border border-border bg-muted px-3 py-2.5 text-sm text-foreground";
  
  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger-muted px-4 py-3 text-sm font-medium text-danger"
        >
          {error}
        </div>
      )}
      
      {/* Exception details */}
      <section className="space-y-5 rounded-xl border border-border bg-background p-5">
        <div>
          <h3 className="text-base font-semibold text-foreground">
            Exception Details
          </h3>
          
          <p className="mt-1 text-sm text-muted-foreground">
            {isEditMode
              ? "Update the reason for this exception."
              : "Choose the reason for the exception and who it affects."}
          </p>
        </div>
        
        <div>
          <label htmlFor="exception-type" className={labelClassName}>
            Exception type <span className="text-destructive">*</span>
          </label>
          
          <select
            id="exception-type"
            value={type}
            onChange={(event) => setType(event.target.value as ExceptionType)}
            className={inputClassName}
            required
            disabled={isSubmitting}
          >
            {exceptionTypes.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={labelClassName}>Exception scope</label>

          {isEditMode ? (
            <>
              <div className={readOnlyValueClassName}>
                {selectedScope?.label ?? scope}
              </div>

              <p className="mt-1.5 text-xs text-muted-foreground">
                {selectedScope?.description} Scope cannot be changed after an
                exception has been created.
              </p>
            </>
          ) : (
            <>
              <select
                id="exception-scope"
                value={scope}
                onChange={(event) =>
                  handleScopeChange(event.target.value as ExceptionScope)
                }
                className={inputClassName}
                required
                disabled={isSubmitting}
              >
                {scopes.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

              <p className="mt-1.5 text-xs text-muted-foreground">
                {selectedScope?.description}
              </p>
            </>
          )}
        </div>

        {scope === "PROFESSIONAL" && (
          <div>
            <label className={labelClassName}>Healthcare professional</label>

            {isEditMode ? (
              <div className={readOnlyValueClassName}>
                {initialValues?.professionalName ??
                  "Professional information unavailable"}
              </div>
            ) : (
              <select
                id="professional"
                value={professionalId}
                onChange={(event) =>
                  handleProfessionalChange(event.target.value)
                }
                className={inputClassName}
                required
                disabled={isSubmitting || !professionals.length}
              >
                <option value="">Select a professional</option>

                {professionals.map((professional) => (
                  <option key={professional.id} value={professional.id}>
                    {professional.firstName} {professional.lastName} —{" "}
                    {professional.jobTitle}
                    {professional.specialty
                      ? ` (${professional.specialty})`
                      : ""}
                  </option>
                ))}
              </select>
            )}

            {!isEditMode && !professionals.length && (
              <p className="mt-1.5 text-xs text-muted-foreground">
                No eligible healthcare professionals are currently available.
              </p>
            )}
          </div>
        )}

        {(scope === "LOCATION" || scope === "PROFESSIONAL") && (
          <div>
            <label className={labelClassName}>Healthcare location</label>

            {isEditMode ? (
              <div className={readOnlyValueClassName}>
                {scope === "PROFESSIONAL" && !initialValues?.locationId
                  ? "All assigned locations"
                  : (initialValues?.locationName ??
                    "Location information unavailable")}

                {initialValues?.locationAddress && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {initialValues.locationAddress}
                  </p>
                )}
              </div>
            ) : (
              <>
                <select
                  id="location"
                  value={locationId}
                  onChange={(event) => setLocationId(event.target.value)}
                  className={inputClassName}
                  required={scope === "LOCATION"}
                  disabled={
                    isSubmitting ||
                    (scope === "PROFESSIONAL" &&
                      (!professionalId || !professionalLocations.length))
                  }
                >
                  <option value="">
                    {scope === "LOCATION"
                      ? "Select a location"
                      : "All assigned locations"}
                  </option>

                  {availableLocations.map((location) => (
                    <option key={location.id} value={location.id}>
                      {location.name} — {location.city}, {location.state}
                    </option>
                  ))}
                </select>

                {scope === "PROFESSIONAL" &&
                  professionalId &&
                  !professionalLocations.length && (
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      This professional has no active healthcare location
                      assignments. You can still create an exception that
                      applies across their locations.
                    </p>
                  )}
              </>
            )}
          </div>
        )}
      </section>

      {/* Exception period */}
      <section className="space-y-5 rounded-xl border border-border bg-background p-5">
        <div>
          <h3 className="text-base font-semibold text-foreground">
            Exception Period
          </h3>

          <p className="mt-1 text-sm text-muted-foreground">
            Specify when the exception begins and ends.
          </p>
        </div>

        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            checked={isAllDay}
            onChange={(event) => setIsAllDay(event.target.checked)}
            disabled={isSubmitting}
            className="mt-1 h-4 w-4 rounded border-border accent-primary"
          />

          <span>
            <span className="block text-sm font-medium text-foreground">
              All-day exception
            </span>

            <span className="mt-1 block text-xs text-muted-foreground">
              The selected dates are treated as inclusive full days.
            </span>
          </span>
        </label>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="start-date" className={labelClassName}>
              Start date <span className="text-destructive">*</span>
            </label>

            <input
              id="start-date"
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              className={inputClassName}
              required
              disabled={isSubmitting}
              max={endDate || undefined}
            />
          </div>

          <div>
            <label htmlFor="end-date" className={labelClassName}>
              End date <span className="text-destructive">*</span>
            </label>

            <input
              id="end-date"
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(event) => setEndDate(event.target.value)}
              className={inputClassName}
              required
              disabled={isSubmitting}
            />
          </div>
        </div>

        {!isAllDay && (
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="start-time" className={labelClassName}>
                Start time <span className="text-destructive">*</span>
              </label>

              <input
                id="start-time"
                type="time"
                value={startTime}
                onChange={(event) => setStartTime(event.target.value)}
                className={inputClassName}
                required
                disabled={isSubmitting}
              />
            </div>

            <div>
              <label htmlFor="end-time" className={labelClassName}>
                End time <span className="text-destructive">*</span>
              </label>

              <input
                id="end-time"
                type="time"
                value={endTime}
                onChange={(event) => setEndTime(event.target.value)}
                className={inputClassName}
                required
                disabled={isSubmitting}
              />
            </div>
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          All dates and times are interpreted using the Africa/Lagos timezone.
        </p>
      </section>

      {/* Additional information */}
      <section className="space-y-5 rounded-xl border border-border bg-background p-5">
        <div>
          <h3 className="text-base font-semibold text-foreground">
            Additional Information
          </h3>

          <p className="mt-1 text-sm text-muted-foreground">
            Add any relevant details about this exception.
          </p>
        </div>

        <div>
          <label htmlFor="notes" className={labelClassName}>
            Notes{" "}
            <span className="font-normal text-muted-foreground">
              (Optional)
            </span>
          </label>

          <textarea
            id="notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            className={inputClassName}
            rows={4}
            maxLength={1000}
            placeholder="Enter additional information..."
            disabled={isSubmitting}
          />

          <p className="mt-1.5 text-right text-xs text-muted-foreground">
            {notes.length}/1000
          </p>
        </div>
      </section>

      {/* Form actions */}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={() =>
            router.push(
              isEditMode
                ? `/admin/availability-exceptions/${initialValues!.exceptionId}`
                : "/admin/availability-exceptions",
            )
          }
          disabled={isSubmitting}
          className="rounded-lg border border-border px-5 py-2.5 text-sm font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting
            ? isEditMode
              ? "Saving changes..."
              : "Creating exception..."
            : isEditMode
              ? "Save Changes"
              : "Create exception"}
        </button>
      </div>
    </form>
  );
}
