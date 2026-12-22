import Link from "next/link";
import { FiCalendar, FiClock, FiEye, FiEdit2 } from "react-icons/fi";

import AppointmentCancelDialog from "./appointment-cancel-dialog";

type AppointmentStatus =
  | "REQUESTED"
  | "UNDER_REVIEW"
  | "PROPOSAL_SENT"
  | "CONFIRMED"
  | "COMPLETED"
  | "CANCELLED"
  | "DECLINED"
  | "NO_SHOW"
  | "VOIDED";

export type Appointment = {
  id: string;
  reference: string;
  patientName: string;
  status: AppointmentStatus;
  preferredStartAt: Date | null;
  preferredEndAt: Date | null;
  createdAt: Date;
  service: {
    id: string;
    name: string;
  };
  professional: {
    id: string;
    firstName: string;
    lastName: string;
    jobTitle: string | null;
  } | null;
  ownerAdmin: {
    id: string;
    name: string;
  } | null;
};

interface AppointmentsTableProps {
  appointments: Appointment[];
  canCancel?: boolean;
}

const statusLabels: Record<AppointmentStatus, string> = {
  REQUESTED: "Requested",
  UNDER_REVIEW: "Under Review",
  PROPOSAL_SENT: "Awaiting Response",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  DECLINED: "Declined",
  NO_SHOW: "No Show",
  VOIDED: "Voided",
};

const statusStyles: Record<AppointmentStatus, string> = {
  REQUESTED: "bg-warning-muted text-warning",
  UNDER_REVIEW: "bg-info-muted text-info",
  PROPOSAL_SENT: "bg-info-muted text-info",
  CONFIRMED: "bg-success-muted text-success",
  COMPLETED: "bg-success-muted text-success",
  CANCELLED: "bg-danger-muted text-danger",
  DECLINED: "bg-danger-muted text-danger",
  NO_SHOW: "bg-danger-muted text-danger",
  VOIDED: "bg-danger-muted text-danger",
};

const editableStatuses: AppointmentStatus[] = ["REQUESTED", "UNDER_REVIEW"];

const cancellableStatuses: AppointmentStatus[] = [
  "REQUESTED",
  "UNDER_REVIEW",
  "PROPOSAL_SENT",
  "CONFIRMED",
];

function formatLagosDate(date: Date | null) {
  if (!date) return "Not specified";

  return new Intl.DateTimeFormat("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Lagos",
  }).format(new Date(date));
}

function formatLagosTime(date: Date | null) {
  if (!date) return null;

  return new Intl.DateTimeFormat("en-NG", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Africa/Lagos",
  }).format(new Date(date));
}

function getProfessionalName(professional: Appointment["professional"]) {
  if (!professional) return "Unassigned";

  return `${professional.firstName} ${professional.lastName}`.trim();
}

export default function AppointmentsTable({
  appointments,
  canCancel = false,
}: AppointmentsTableProps) {
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-brand-white shadow-sm">
      <div className="flex flex-col gap-2 border-b border-border p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-foreground">
            Appointment Requests
          </h3>

          <p className="mt-1 text-sm text-brand-grey">
            Review and manage submitted appointment requests.
          </p>
        </div>

        <p className="text-sm text-brand-grey">
          {appointments.length}{" "}
          {appointments.length === 1 ? "record" : "records"}
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-262.5 text-left text-sm">
          <thead className="bg-muted text-xs uppercase text-brand-grey">
            <tr>
              <th className="px-5 py-4 font-medium">Reference</th>
              <th className="px-5 py-4 font-medium">Patient</th>
              <th className="px-5 py-4 font-medium">Service</th>
              <th className="px-5 py-4 font-medium">Preferred Date</th>
              <th className="px-5 py-4 font-medium">Professional</th>
              <th className="px-5 py-4 font-medium">Responsible Admin</th>
              <th className="px-5 py-4 font-medium">Status</th>
              <th className="px-5 py-4 text-right font-medium">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-border">
            {appointments.length > 0 ? (
              appointments.map((appointment) => (
                <tr
                  key={appointment.id}
                  className="transition-colors hover:bg-muted/50"
                >
                  <td className="whitespace-nowrap px-5 py-4 font-medium">
                    <Link
                      href={`/admin/appointments/${appointment.id}`}
                      className="text-primary transition-colors hover:text-secondary hover:underline"
                    >
                      {appointment.reference}
                    </Link>
                  </td>

                  <td className="whitespace-nowrap px-5 py-4 font-medium text-foreground">
                    {appointment.patientName}
                  </td>

                  <td className="whitespace-nowrap px-5 py-4 text-brand-grey">
                    {appointment.service.name}
                  </td>

                  <td className="whitespace-nowrap px-5 py-4 text-brand-grey">
                    <div className="flex items-center gap-2">
                      <FiCalendar size={15} aria-hidden="true" />
                      {formatLagosDate(appointment.preferredStartAt)}
                    </div>

                    {appointment.preferredStartAt && (
                      <div className="mt-1 flex items-center gap-2 text-xs">
                        <FiClock size={13} aria-hidden="true" />
                        {formatLagosTime(appointment.preferredStartAt)}
                      </div>
                    )}
                  </td>

                  <td className="whitespace-nowrap px-5 py-4 text-brand-grey">
                    {getProfessionalName(appointment.professional)}
                  </td>

                  <td className="whitespace-nowrap px-5 py-4 text-brand-grey">
                    {appointment.ownerAdmin?.name ?? "Unassigned"}
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${statusStyles[appointment.status]}`}
                    >
                      {statusLabels[appointment.status]}
                    </span>
                  </td>

                  <td className="whitespace-nowrap px-5 py-4">
                    <div className="flex items-center justify-end gap-2">
                      {editableStatuses.includes(appointment.status) && (
                        <Link
                          href={`/admin/appointments/${appointment.id}/edit`}
                          title="Edit appointment"
                          aria-label={`Edit appointment ${appointment.reference}`}
                          className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-border px-3 text-brand-grey transition hover:border-primary hover:bg-primary/5 hover:text-primary"
                        >
                          <FiEdit2 size={16} aria-hidden="true" />
                          <span className="text-xs font-medium">Edit</span>
                        </Link>
                      )}

                      <Link
                        href={`/admin/appointments/${appointment.id}`}
                        title="View appointment"
                        aria-label={`View appointment ${appointment.reference}`}
                        className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-border px-3 text-brand-grey transition hover:border-primary hover:bg-primary/5 hover:text-primary"
                      >
                        <FiEye size={16} aria-hidden="true" />
                        <span className="text-xs font-medium">View</span>
                      </Link>

                      {canCancel &&
                        cancellableStatuses.includes(appointment.status) && (
                          <AppointmentCancelDialog
                            appointmentId={appointment.id}
                            appointmentReference={appointment.reference}
                          />
                        )}
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={8}
                  className="px-5 py-12 text-center text-sm text-brand-grey"
                >
                  No appointment requests found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
