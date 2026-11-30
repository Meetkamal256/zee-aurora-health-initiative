import { FiEye } from "react-icons/fi";

export type Appointment = {
  id: string;
  reference: string;
  patientName: string;
  patientEmail: string;
  patientPhone: string;
  service: string;
  requestedDate: string;
  requestedTime: string;
  assignedProfessional: string | null;
  status:
    | "Pending"
    | "Under Review"
    | "Confirmed"
    | "Rescheduled"
    | "Cancelled"
    | "Completed";
};

interface AppointmentsTableProps {
  appointments: Appointment[];
}

const statusStyles: Record<Appointment["status"], string> = {
  Pending: "bg-warning-muted text-warning",
  "Under Review": "bg-info-muted text-info",
  Confirmed: "bg-success-muted text-success",
  Rescheduled: "bg-info-muted text-info",
  Cancelled: "bg-danger-muted text-danger",
  Completed: "bg-success-muted text-success",
};

export default function AppointmentsTable({
  appointments,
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
              <th className="px-5 py-4 font-medium">Requested Date</th>
              <th className="px-5 py-4 font-medium">Professional</th>
              <th className="px-5 py-4 font-medium">Status</th>
              <th className="px-5 py-4 font-medium">Action</th>
            </tr>
          </thead>
          
          <tbody className="divide-y divide-border">
            {appointments.length > 0 ? (
              appointments.map((appointment) => (
                <tr
                  key={appointment.id}
                  className="transition-colors hover:bg-muted/50"
                >
                  <td className="whitespace-nowrap px-5 py-4 font-medium text-primary">
                    {appointment.reference}
                  </td>
                  
                  <td className="px-5 py-4">
                    <p className="whitespace-nowrap font-medium text-foreground">
                      {appointment.patientName}
                    </p>
                    <p className="mt-1 text-xs text-brand-grey">
                      {appointment.patientEmail}
                    </p>
                    <p className="mt-1 text-xs text-brand-grey">
                      {appointment.patientPhone}
                    </p>
                  </td>
                  
                  <td className="whitespace-nowrap px-5 py-4 text-brand-grey">
                    {appointment.service}
                  </td>
                  
                  <td className="whitespace-nowrap px-5 py-4 text-brand-grey">
                    <p>{appointment.requestedDate}</p>
                    <p className="mt-1 text-xs">{appointment.requestedTime}</p>
                  </td>
                  
                  <td className="whitespace-nowrap px-5 py-4 text-brand-grey">
                    {appointment.assignedProfessional ?? "Unassigned"}
                  </td>
                  
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${statusStyles[appointment.status]}`}
                    >
                      {appointment.status}
                    </span>
                  </td>
                  
                  <td className="px-5 py-4">
                    <button
                      type="button"
                      aria-label={`View appointment ${appointment.reference}`}
                      className="inline-flex items-center gap-2 font-medium text-primary hover:underline"
                    >
                      <FiEye size={16} />
                      View
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={7}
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
