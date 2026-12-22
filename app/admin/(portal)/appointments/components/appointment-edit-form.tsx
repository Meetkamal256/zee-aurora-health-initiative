"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FiSave } from "react-icons/fi";

import { updateAppointment } from "../actions/update-appointment";

type AppointmentMode = "IN_PERSON" | "HOME_VISIT" | "VIRTUAL";
type AppointmentSource =
  | "WEBSITE"
  | "ADMIN"
  | "PHONE"
  | "EMAIL"
  | "WHATSAPP"
  | "OTHER";
type AppointmentContactType = "PATIENT" | "REPRESENTATIVE";

type AppointmentEditFormProps = {
  appointment: {
    id: string;
    reference: string;
    status: string;
    source: AppointmentSource;
    patientName: string;
    patientEmail: string | null;
    patientPhone: string;
    contactType: AppointmentContactType;
    contactName: string;
    contactEmail: string | null;
    contactPhone: string;
    serviceId: string;
    mode: AppointmentMode | null;
    locationId: string | null;
    preferredStartAt: Date | null;
    preferredEndAt: Date | null;
    requestNotes: string | null;
  };
  services: {
    id: string;
    name: string;
    isActive: boolean;
    eligibilityStatus: string;
    acceptsAppointments: boolean;
    appointmentModes: {
      mode: AppointmentMode;
    }[];
  }[];
  locations: {
    id: string;
    name: string;
    type: string;
    addressLine1: string;
    addressLine2: string | null;
    city: string;
    state: string;
    country: string;
    isActive: boolean;
  }[];
};

const appointmentSources: {
  value: AppointmentSource;
  label: string;
}[] = [
  { value: "WEBSITE", label: "Website" },
  { value: "ADMIN", label: "Admin-created" },
  { value: "PHONE", label: "Phone" },
  { value: "EMAIL", label: "Email" },
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "OTHER", label: "Other" },
];

const appointmentModeLabels: Record<AppointmentMode, string> = {
  IN_PERSON: "In Person",
  HOME_VISIT: "Home Visit",
  VIRTUAL: "Virtual",
};

function formatLagosDate(date: Date | null): string {
  if (!date) return "";

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function formatLagosTime(date: Date | null): string {
  if (!date) return "";

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Lagos",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

export default function AppointmentEditForm({
  appointment,
  services,
  locations,
}: AppointmentEditFormProps) {
  const router = useRouter();

  // Patient information.
  const [patientName, setPatientName] = useState(appointment.patientName);
  const [patientEmail, setPatientEmail] = useState(
    appointment.patientEmail ?? "",
  );
  const [patientPhone, setPatientPhone] = useState(appointment.patientPhone);

  // Contact information.
  const [contactType, setContactType] = useState<AppointmentContactType>(
    appointment.contactType,
  );
  const [contactName, setContactName] = useState(appointment.contactName ?? "");
  const [contactEmail, setContactEmail] = useState(
    appointment.contactEmail ?? "",
  );
  const [contactPhone, setContactPhone] = useState(
    appointment.contactPhone ?? "",
  );

  // Appointment request.
  const [source, setSource] = useState<AppointmentSource>(appointment.source);
  const [serviceId, setServiceId] = useState(appointment.serviceId);
  const [mode, setMode] = useState<AppointmentMode | "">(
    appointment.mode ?? "",
  );
  const [locationId, setLocationId] = useState(appointment.locationId ?? "");
  const [preferredDate, setPreferredDate] = useState(
    formatLagosDate(appointment.preferredStartAt),
  );
  const [preferredStartTime, setPreferredStartTime] = useState(
    formatLagosTime(appointment.preferredStartAt),
  );
  const [preferredEndTime, setPreferredEndTime] = useState(
    formatLagosTime(appointment.preferredEndAt),
  );

  // Additional information.
  const [requestNotes, setRequestNotes] = useState(
    appointment.requestNotes ?? "",
  );

  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedService = services.find((service) => service.id === serviceId);

  const availableModes = selectedService?.appointmentModes ?? [];

  function handleServiceChange(value: string) {
    setServiceId(value);
    setLocationId("");

    const service = services.find((item) => item.id === value);

    setMode(service?.appointmentModes[0]?.mode ?? "");
  }

  function handleModeChange(value: AppointmentMode) {
    setMode(value);

    if (value !== "IN_PERSON") {
      setLocationId("");
    }
  }

  function handleContactTypeChange(value: AppointmentContactType) {
    setContactType(value);

    if (value === "PATIENT") {
      setContactName("");
      setContactEmail("");
      setContactPhone("");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!selectedService) {
      setError("Please select a healthcare service.");
      return;
    }

    if (!mode) {
      setError("Please select an appointment mode.");
      return;
    }

    if (contactType === "REPRESENTATIVE") {
      if (!contactName.trim() || !contactPhone.trim()) {
        setError("Please provide the representative's name and phone number.");
        return;
      }
    }

    const hasDate = Boolean(preferredDate);
    const hasStartTime = Boolean(preferredStartTime);
    const hasEndTime = Boolean(preferredEndTime);

    if (
      (hasDate || hasStartTime || hasEndTime) &&
      !(hasDate && hasStartTime && hasEndTime)
    ) {
      setError(
        "Please provide the preferred date, start time and end time together, or leave all three empty.",
      );
      return;
    }

    if (hasStartTime && hasEndTime && preferredEndTime <= preferredStartTime) {
      setError("The preferred end time must be later than the start time.");
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await updateAppointment({
        appointmentId: appointment.id,
        source,
        patientName,
        patientEmail: patientEmail || null,
        patientPhone,
        contactType,
        contactName: contactType === "REPRESENTATIVE" ? contactName : null,
        contactEmail:
          contactType === "REPRESENTATIVE" ? contactEmail || null : null,
        contactPhone: contactType === "REPRESENTATIVE" ? contactPhone : null,
        serviceId,
        mode,
        locationId: mode === "IN_PERSON" ? locationId || null : null,
        preferredDate: preferredDate || null,
        preferredStartTime: preferredStartTime || null,
        preferredEndTime: preferredEndTime || null,
        requestNotes: requestNotes || null,
      });

      if (!result.success) {
        setError(result.message);
        return;
      }

      router.push(`/admin/appointments/${appointment.id}`);
      router.refresh();
    } catch (submitError) {
      console.error("Failed to update appointment:", submitError);

      setError(
        "Something went wrong while updating the appointment. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const inputClassName =
    "mt-2 w-full rounded-lg border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10";

  const labelClassName = "text-sm font-medium text-foreground";

  const sectionHeadingClassName = "text-base font-semibold text-foreground";

  return (
    <div className="space-y-6">
      {error && (
        <div
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          role="alert"
        >
          {error}
        </div>
      )}

      <div className="rounded-lg border border-border bg-muted p-4">
        <p className="text-sm text-brand-grey">
          Editing appointment{" "}
          <span className="font-semibold text-foreground">
            {appointment.reference}
          </span>
        </p>
        <p className="mt-1 text-xs text-brand-grey">
          Only requested and under-review appointments can be edited.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Patient information */}
        <section className="space-y-5">
          <div>
            <h3 className={sectionHeadingClassName}>Patient Information</h3>
            <p className="mt-1 text-sm text-brand-grey">
              Update the details of the person requesting healthcare services.
            </p>
          </div>

          <div>
            <label htmlFor="patientName" className={labelClassName}>
              Patient Full Name <span className="text-red-500">*</span>
            </label>
            <input
              id="patientName"
              type="text"
              value={patientName}
              onChange={(event) => setPatientName(event.target.value)}
              className={inputClassName}
              placeholder="Enter patient's full name"
              maxLength={150}
              required
              disabled={isSubmitting}
            />
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="patientPhone" className={labelClassName}>
                Patient Phone Number <span className="text-red-500">*</span>
              </label>
              <input
                id="patientPhone"
                type="tel"
                value={patientPhone}
                onChange={(event) => setPatientPhone(event.target.value)}
                className={inputClassName}
                placeholder="Enter phone number"
                maxLength={30}
                required
                disabled={isSubmitting}
              />
            </div>

            <div>
              <label htmlFor="patientEmail" className={labelClassName}>
                Patient Email Address
              </label>
              <input
                id="patientEmail"
                type="email"
                value={patientEmail}
                onChange={(event) => setPatientEmail(event.target.value)}
                className={inputClassName}
                placeholder="Enter email address"
                maxLength={254}
                disabled={isSubmitting}
              />
            </div>
          </div>
        </section>

        <div className="border-t border-border" />

        {/* Contact information */}
        <section className="space-y-5">
          <div>
            <h3 className={sectionHeadingClassName}>Appointment Contact</h3>
            <p className="mt-1 text-sm text-brand-grey">
              Specify who should be contacted regarding this appointment.
            </p>
          </div>

          <div>
            <label htmlFor="contactType" className={labelClassName}>
              Contact Type <span className="text-red-500">*</span>
            </label>
            <select
              id="contactType"
              value={contactType}
              onChange={(event) =>
                handleContactTypeChange(
                  event.target.value as AppointmentContactType,
                )
              }
              className={inputClassName}
              disabled={isSubmitting}
              required
            >
              <option value="PATIENT">Patient</option>
              <option value="REPRESENTATIVE">Representative</option>
            </select>
          </div>

          {contactType === "PATIENT" && (
            <p className="rounded-lg border border-border bg-muted p-3 text-sm text-brand-grey">
              The patient&apos;s contact details will be used for appointment
              communication.
            </p>
          )}

          {contactType === "REPRESENTATIVE" && (
            <div className="space-y-5 rounded-lg border border-border p-4">
              <div>
                <label htmlFor="contactName" className={labelClassName}>
                  Representative Full Name{" "}
                  <span className="text-red-500">*</span>
                </label>
                <input
                  id="contactName"
                  type="text"
                  value={contactName}
                  onChange={(event) => setContactName(event.target.value)}
                  className={inputClassName}
                  placeholder="Enter representative's full name"
                  maxLength={150}
                  required
                  disabled={isSubmitting}
                />
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label htmlFor="contactPhone" className={labelClassName}>
                    Representative Phone Number{" "}
                    <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="contactPhone"
                    type="tel"
                    value={contactPhone}
                    onChange={(event) => setContactPhone(event.target.value)}
                    className={inputClassName}
                    placeholder="Enter phone number"
                    maxLength={30}
                    required
                    disabled={isSubmitting}
                  />
                </div>

                <div>
                  <label htmlFor="contactEmail" className={labelClassName}>
                    Representative Email Address
                  </label>
                  <input
                    id="contactEmail"
                    type="email"
                    value={contactEmail}
                    onChange={(event) => setContactEmail(event.target.value)}
                    className={inputClassName}
                    placeholder="Enter email address"
                    maxLength={254}
                    disabled={isSubmitting}
                  />
                </div>
              </div>
            </div>
          )}
        </section>

        <div className="border-t border-border" />

        {/* Appointment request */}
        <section className="space-y-5">
          <div>
            <h3 className={sectionHeadingClassName}>Appointment Request</h3>
            <p className="mt-1 text-sm text-brand-grey">
              Update the request source, healthcare service and preferred
              appointment details.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="source" className={labelClassName}>
                Request Source <span className="text-red-500">*</span>
              </label>
              <select
                id="source"
                value={source}
                onChange={(event) =>
                  setSource(event.target.value as AppointmentSource)
                }
                className={inputClassName}
                required
                disabled={isSubmitting}
              >
                {appointmentSources.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="serviceId" className={labelClassName}>
                Healthcare Service <span className="text-red-500">*</span>
              </label>
              <select
                id="serviceId"
                value={serviceId}
                onChange={(event) => handleServiceChange(event.target.value)}
                className={inputClassName}
                required
                disabled={isSubmitting}
              >
                <option value="">Select a healthcare service</option>
                {services.map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.name}
                    {!service.isActive ||
                    service.eligibilityStatus !== "APPROVED" ||
                    !service.acceptsAppointments
                      ? " (Currently unavailable)"
                      : ""}
                  </option>
                ))}
              </select>
            </div>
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
                  handleModeChange(event.target.value as AppointmentMode)
                }
                className={inputClassName}
                required
                disabled={isSubmitting || !availableModes.length}
              >
                <option value="">Select appointment mode</option>

                {mode && !availableModes.some((item) => item.mode === mode) && (
                  <option value={mode}>
                    {appointmentModeLabels[mode]} (Existing selection)
                  </option>
                )}

                {availableModes.map((item) => (
                  <option key={item.mode} value={item.mode}>
                    {appointmentModeLabels[item.mode]}
                  </option>
                ))}
              </select>
            </div>

            {mode === "IN_PERSON" && (
              <div>
                <label htmlFor="locationId" className={labelClassName}>
                  Healthcare Location
                </label>
                <select
                  id="locationId"
                  value={locationId}
                  onChange={(event) => setLocationId(event.target.value)}
                  className={inputClassName}
                  disabled={isSubmitting || !locations.length}
                >
                  <option value="">Location not yet specified</option>
                  {locations.map((location) => (
                    <option key={location.id} value={location.id}>
                      {location.name} — {location.city}, {location.state}
                      {!location.isActive ? " (Inactive)" : ""}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {mode && (
            <p className="rounded-lg border border-border bg-muted p-3 text-sm text-brand-grey">
              {mode === "IN_PERSON"
                ? "The patient prefers to attend a healthcare location. You can specify the location now or leave it for the review process."
                : mode === "HOME_VISIT"
                  ? "The patient prefers a home visit. The patient's location details can be coordinated during review."
                  : "The patient prefers a virtual appointment. Connection details can be coordinated during review."}
            </p>
          )}

          <div>
            <h4 className="text-sm font-medium text-foreground">
              Preferred Date and Time
              <span className="ml-2 text-xs font-normal text-brand-grey">
                Optional
              </span>
            </h4>
            <p className="mt-1 text-sm text-brand-grey">
              Update the patient&apos;s preferred date and time if provided. This
              does not confirm or reserve an appointment slot.
            </p>
          </div>
          
          <div>
            <label htmlFor="preferredDate" className={labelClassName}>
              Preferred Date
            </label>
            <input
              id="preferredDate"
              type="date"
              value={preferredDate}
              onChange={(event) => setPreferredDate(event.target.value)}
              className={inputClassName}
              disabled={isSubmitting}
            />
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="preferredStartTime" className={labelClassName}>
                Preferred Start Time
              </label>
              <input
                id="preferredStartTime"
                type="time"
                value={preferredStartTime}
                onChange={(event) => setPreferredStartTime(event.target.value)}
                className={inputClassName}
                disabled={isSubmitting}
              />
            </div>

            <div>
              <label htmlFor="preferredEndTime" className={labelClassName}>
                Preferred End Time
              </label>
              <input
                id="preferredEndTime"
                type="time"
                value={preferredEndTime}
                onChange={(event) => setPreferredEndTime(event.target.value)}
                className={inputClassName}
                disabled={isSubmitting}
              />
            </div>
          </div>
        </section>

        <div className="border-t border-border" />

        {/* Additional information */}
        <section className="space-y-5">
          <div>
            <h3 className={sectionHeadingClassName}>Additional Information</h3>
            <p className="mt-1 text-sm text-brand-grey">
              Update any relevant information provided by the patient or their
              representative.
            </p>
          </div>

          <div>
            <label htmlFor="requestNotes" className={labelClassName}>
              Request Notes
            </label>
            <textarea
              id="requestNotes"
              value={requestNotes}
              onChange={(event) => setRequestNotes(event.target.value)}
              className={`${inputClassName} min-h-28 resize-y`}
              placeholder="Enter any additional information about this request..."
              maxLength={5000}
              disabled={isSubmitting}
            />
            <p className="mt-1 text-right text-xs text-brand-grey">
              {requestNotes.length}/5000 characters
            </p>
          </div>
        </section>

        <div className="flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:justify-end">
          <Link
            href={`/admin/appointments/${appointment.id}`}
            className="rounded-lg border border-border px-5 py-3 text-center text-sm font-medium text-foreground transition-colors hover:border-secondary hover:bg-secondary hover:text-brand-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-medium text-brand-white transition-colors hover:bg-secondary hover:text-brand-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            <FiSave className="h-4 w-4" aria-hidden="true" />
            {isSubmitting ? "Saving Changes..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
