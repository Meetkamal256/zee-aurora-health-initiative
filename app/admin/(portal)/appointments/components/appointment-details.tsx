import {
  FiCalendar,
  FiClock,
  FiUser,
  FiUsers,
  FiClipboard,
  FiBriefcase,
  FiActivity,
  FiFileText,
} from "react-icons/fi";

import AppointmentCancelDialog from "./appointment-cancel-dialog";
import StartAppointmentReviewButton from "./start-appointment-review-button";
import type { getAppointmentById } from "../data/get-appointment-by-id";

import AssignProfessionalDialog from "./assign-professional-dialog";
import type { getAssignableProfessionals } from "../data/get-assignable-professionals";

type AppointmentDetailsData = NonNullable<
  Awaited<ReturnType<typeof getAppointmentById>>
>;

type AssignableProfessionalsData = NonNullable<
  Awaited<ReturnType<typeof getAssignableProfessionals>>
> | null;

interface AppointmentDetailsProps {
  appointment: AppointmentDetailsData;
  canCancel?: boolean;
  canStartReview?: boolean;
  canAssignProfessional?: boolean;
  assignableProfessionals?: AssignableProfessionalsData;
}

function formatDate(date: Date | null) {
  if (!date) return "Not provided";

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Lagos",
  }).format(new Date(date));
}

function formatDateTime(date: Date | null) {
  if (!date) return "Not provided";

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Africa/Lagos",
  }).format(new Date(date));
}

function formatEnum(value: string | null | undefined) {
  if (!value) return "Not provided";

  return value
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function formatName(
  firstName: string | null | undefined,
  lastName: string | null | undefined,
) {
  return [firstName, lastName].filter(Boolean).join(" ") || "Not assigned";
}

function DetailItem({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-medium text-brand-grey">{label}</p>
      <p className="mt-2 wrap-break-word text-sm text-foreground">
        {value || "Not provided"}
      </p>
    </div>
  );
}

function SectionHeading({
  icon: Icon,
  title,
}: {
  icon: React.ElementType;
  title: string;
}) {
  return (
    <div className="mb-5 flex items-center gap-3">
      <Icon className="text-primary" size={20} />
      <h3 className="text-lg font-semibold text-foreground">{title}</h3>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const statusStyles: Record<string, string> = {
    REQUESTED: "bg-warning-muted text-warning",
    UNDER_REVIEW: "bg-primary/10 text-primary",
    PROPOSAL_SENT: "bg-warning-muted text-warning",
    CONFIRMED: "bg-success-muted text-success",
    COMPLETED: "bg-success-muted text-success",
    CANCELLED: "bg-muted text-brand-grey",
    DECLINED: "bg-danger-muted text-danger",
    NO_SHOW: "bg-danger-muted text-danger",
    VOIDED: "bg-muted text-brand-grey",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
        statusStyles[status] ?? "bg-muted text-foreground"
      }`}
    >
      {formatEnum(status)}
    </span>
  );
}

export default function AppointmentDetails({
  appointment,
  canCancel = false,
  canStartReview,
  canAssignProfessional = false,
  assignableProfessionals = null,
}: AppointmentDetailsProps) {
  const professionalName = appointment.professional
    ? formatName(
        appointment.professional.firstName,
        appointment.professional.lastName,
      )
    : appointment.professionalNameSnapshot || "Not assigned";

  const locationAddress = appointment.location
    ? [
        appointment.location.addressLine1,
        appointment.location.city,
        appointment.location.state,
        appointment.location.country,
      ]
        .filter(Boolean)
        .join(", ")
    : appointment.locationAddressSnapshot;

  const servicePrice = appointment.servicePriceAmountSnapshot
    ? `${appointment.serviceCurrencySnapshot ?? ""} ${appointment.servicePriceAmountSnapshot.toString()}`
    : "Not provided";

  const cancellableStatuses = [
    "REQUESTED",
    "UNDER_REVIEW",
    "PROPOSAL_SENT",
    "CONFIRMED",
  ];

  const canCancelAppointment =
    canCancel && cancellableStatuses.includes(appointment.status);

  const canStartReviewAppointment =
    canStartReview && appointment.status === "REQUESTED";

  return (
    <div className="space-y-6">
      {/* Appointment overview */}
      <section className="rounded-xl border border-border bg-background p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-medium text-brand-grey">
              Appointment Reference
            </p>

            <h3 className="mt-2 break-all text-xl font-semibold text-foreground">
              {appointment.reference}
            </h3>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <StatusBadge status={appointment.status} />

              <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-foreground">
                {formatEnum(appointment.source)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canStartReviewAppointment && (
              <StartAppointmentReviewButton appointmentId={appointment.id} />
            )}

            {canAssignProfessional &&
              appointment.status === "UNDER_REVIEW" &&
              assignableProfessionals && (
                <AssignProfessionalDialog
                  appointmentId={appointment.id}
                  appointmentReference={appointment.reference}
                  currentProfessionalName={professionalName}
                  assignmentData={assignableProfessionals}
                />
              )}
            
            {canCancelAppointment && (
              <AppointmentCancelDialog
                appointmentId={appointment.id}
                appointmentReference={appointment.reference}
              />
            )}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 border-t border-border pt-6 sm:grid-cols-2">
          <DetailItem label="Appointment ID" value={appointment.id} />

          <DetailItem
            label="Appointment Mode"
            value={formatEnum(
              appointment.mode ?? appointment.appointmentModeSnapshot,
            )}
          />

          <DetailItem
            label="Preferred Start"
            value={formatDateTime(appointment.preferredStartAt)}
          />

          <DetailItem
            label="Preferred End"
            value={formatDateTime(appointment.preferredEndAt)}
          />
        </div>
      </section>

      {/* Patient information */}
      <section className="rounded-xl border border-border bg-background p-6">
        <SectionHeading icon={FiUser} title="Patient Information" />

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <DetailItem label="Patient Name" value={appointment.patientName} />
          <DetailItem label="Phone Number" value={appointment.patientPhone} />
          <DetailItem label="Email Address" value={appointment.patientEmail} />
          <DetailItem
            label="Contact Arrangement"
            value={formatEnum(appointment.contactType)}
          />
        </div>
      </section>

      {/* Appointment contact */}
      <section className="rounded-xl border border-border bg-background p-6">
        <SectionHeading icon={FiUsers} title="Appointment Contact" />

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <DetailItem label="Contact Name" value={appointment.contactName} />
          <DetailItem label="Contact Phone" value={appointment.contactPhone} />
          <DetailItem label="Contact Email" value={appointment.contactEmail} />
        </div>
      </section>

      {/* Service information */}
      <section className="rounded-xl border border-border bg-background p-6">
        <SectionHeading icon={FiClipboard} title="Service Information" />

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <DetailItem
            label="Service Name"
            value={appointment.serviceNameSnapshot || appointment.service.name}
          />

          <DetailItem
            label="Service Duration"
            value={
              appointment.serviceDurationMinutesSnapshot
                ? `${appointment.serviceDurationMinutesSnapshot} minutes`
                : "Not provided"
            }
          />

          <DetailItem label="Pricing" value={servicePrice} />

          <DetailItem
            label="Pricing Type"
            value={formatEnum(appointment.servicePricingTypeSnapshot)}
          />
        </div>

        <div className="mt-6 border-t border-border pt-6">
          <DetailItem
            label="Pre-appointment Instructions"
            value={appointment.serviceInstructionsSnapshot}
          />
        </div>
      </section>

      {/* Scheduling and assignment */}
      <section className="rounded-xl border border-border bg-background p-6">
        <SectionHeading icon={FiCalendar} title="Scheduling and Assignment" />

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <DetailItem
            label="Healthcare Professional"
            value={professionalName}
          />

          <DetailItem
            label="Professional Job Title"
            value={appointment.professional?.jobTitle}
          />

          <DetailItem
            label="Professional Specialty"
            value={appointment.professional?.specialty}
          />

          <DetailItem
            label="Location"
            value={
              appointment.locationNameSnapshot || appointment.location?.name
            }
          />

          <DetailItem label="Location Address" value={locationAddress} />

          <DetailItem
            label="Appointment Mode"
            value={formatEnum(
              appointment.mode ?? appointment.appointmentModeSnapshot,
            )}
          />
        </div>
      </section>

      {/* Administrative ownership */}
      <section className="rounded-xl border border-border bg-background p-6">
        <SectionHeading icon={FiBriefcase} title="Administrative Ownership" />

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <DetailItem
            label="Responsible Administrator"
            value={appointment.ownerAdmin?.name}
          />

          <DetailItem
            label="Administrator Email"
            value={appointment.ownerAdmin?.email}
          />

          <DetailItem label="Created By" value={appointment.createdBy?.name} />

          <DetailItem
            label="Creator Email"
            value={appointment.createdBy?.email}
          />
        </div>
      </section>

      {/* Request information */}
      <section className="rounded-xl border border-border bg-background p-6">
        <SectionHeading icon={FiFileText} title="Request Information" />

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <DetailItem
            label="Privacy Acknowledged"
            value={appointment.privacyAcknowledged ? "Yes" : "No"}
          />

          <DetailItem
            label="Privacy Acknowledgement Date"
            value={formatDateTime(appointment.privacyAcknowledgedAt)}
          />
        </div>

        <div className="mt-6 border-t border-border pt-6">
          <DetailItem label="Request Notes" value={appointment.requestNotes} />
        </div>

        {appointment.cancellationReason && (
          <div className="mt-6 border-t border-border pt-6">
            <DetailItem
              label="Cancellation Reason"
              value={formatEnum(appointment.cancellationReason)}
            />
          </div>
        )}
      </section>

      {/* Status history */}
      <section className="rounded-xl border border-border bg-background p-6">
        <SectionHeading icon={FiActivity} title="Status History" />

        {appointment.statusHistory.length === 0 ? (
          <p className="text-sm text-brand-grey">
            No status history available.
          </p>
        ) : (
          <div className="space-y-5">
            {appointment.statusHistory.map((entry) => (
              <div key={entry.id} className="border-l-2 border-primary/30 pl-4">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={entry.newStatus} />

                  {entry.previousStatus && (
                    <span className="text-xs text-brand-grey">
                      From {formatEnum(entry.previousStatus)}
                    </span>
                  )}
                </div>

                <p className="mt-2 text-xs text-brand-grey">
                  {formatDateTime(entry.createdAt)}
                </p>

                <p className="mt-1 text-sm text-foreground">
                  Changed by:{" "}
                  {entry.changedBy?.name || formatEnum(entry.actorType)}
                </p>

                {entry.reason && (
                  <p className="mt-2 text-sm text-brand-grey">{entry.reason}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Assignment history */}
      <section className="rounded-xl border border-border bg-background p-6">
        <SectionHeading icon={FiUsers} title="Assignment History" />

        {appointment.assignmentHistory.length === 0 ? (
          <p className="text-sm text-brand-grey">
            No assignment history available.
          </p>
        ) : (
          <div className="space-y-5">
            {appointment.assignmentHistory.map((entry) => {
              const previousAssignee =
                entry.assignmentType === "ADMIN"
                  ? entry.previousAdmin?.name
                  : entry.previousProfessional
                    ? formatName(
                        entry.previousProfessional.firstName,
                        entry.previousProfessional.lastName,
                      )
                    : null;

              const newAssignee =
                entry.assignmentType === "ADMIN"
                  ? entry.newAdmin?.name
                  : entry.newProfessional
                    ? formatName(
                        entry.newProfessional.firstName,
                        entry.newProfessional.lastName,
                      )
                    : null;

              return (
                <div
                  key={entry.id}
                  className="border-l-2 border-primary/30 pl-4"
                >
                  <p className="text-sm font-medium text-foreground">
                    {formatEnum(entry.assignmentType)} Assignment
                  </p>

                  <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <DetailItem
                      label="Previous Assignee"
                      value={previousAssignee || "Unassigned"}
                    />

                    <DetailItem
                      label="New Assignee"
                      value={newAssignee || "Unassigned"}
                    />
                  </div>

                  <p className="mt-2 text-xs text-brand-grey">
                    {formatDateTime(entry.createdAt)}
                  </p>

                  <p className="mt-1 text-xs text-brand-grey">
                    Changed by:{" "}
                    {entry.changedBy?.name || formatEnum(entry.actorType)}
                  </p>

                  {entry.reason && (
                    <p className="mt-2 text-sm text-brand-grey">
                      {entry.reason}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Record information */}
      <section className="rounded-xl border border-border bg-background p-6">
        <SectionHeading icon={FiClock} title="Record Information" />

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <DetailItem
            label="Date Created"
            value={formatDate(appointment.createdAt)}
          />

          <DetailItem
            label="Last Updated"
            value={formatDateTime(appointment.updatedAt)}
          />
        </div>
      </section>
    </div>
  );
}
