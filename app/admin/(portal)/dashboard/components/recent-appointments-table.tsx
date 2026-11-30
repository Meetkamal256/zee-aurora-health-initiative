const appointments = [
  {
    reference: "ZAHI-2026-001",
    patient: "Amina Yusuf",
    service: "Diabetes Care",
    date: "30 Nov 2026",
    status: "Pending",
  },
  {
    reference: "ZAHI-2026-002",
    patient: "Ibrahim Musa",
    service: "Hypertension Care",
    date: "01 Dec 2026",
    status: "Confirmed",
  },
  {
    reference: "ZAHI-2026-003",
    patient: "Fatima Bello",
    service: "Geriatric Care",
    date: "02 Dec 2026",
    status: "Pending",
  },
  {
    reference: "ZAHI-2026-004",
    patient: "Abdullahi Sani",
    service: "Renal Care",
    date: "03 Dec 2026",
    status: "Cancelled",
  },
  {
    reference: "ZAHI-2026-005",
    patient: "Maryam Ahmed",
    service: "Cancer Care",
    date: "04 Dec 2026",
    status: "Confirmed",
  },
];

const statusStyles = {
  Pending: "bg-warning-muted text-warning",
  Confirmed: "bg-success-muted text-success",
  Cancelled: "bg-danger-muted text-danger",
};

export default function RecentAppointmentsTable() {
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-brand-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-border p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-foreground">
            Recent Appointment Requests
          </h3>

          <p className="mt-1 text-sm text-brand-grey">
            The latest appointment requests submitted to ZAHI (sample data).
          </p>
        </div>

        <button
          type="button"
          className="self-start text-sm font-medium text-primary hover:underline sm:self-auto"
        >
          View all
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-187.5 text-left text-sm">
          <thead className="bg-muted text-xs uppercase text-brand-grey">
            <tr>
              <th className="px-5 py-4 font-medium">Reference</th>
              <th className="px-5 py-4 font-medium">Patient</th>
              <th className="px-5 py-4 font-medium">Service</th>
              <th className="px-5 py-4 font-medium">Date</th>
              <th className="px-5 py-4 font-medium">Status</th>
              <th className="px-5 py-4 font-medium">Action</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-border">
            {appointments.map((appointment) => (
              <tr
                key={appointment.reference}
                className="transition-colors hover:bg-muted/50"
              >
                <td className="whitespace-nowrap px-5 py-4 font-medium text-primary">
                  {appointment.reference}
                </td>

                <td className="whitespace-nowrap px-5 py-4 text-foreground">
                  {appointment.patient}
                </td>

                <td className="whitespace-nowrap px-5 py-4 text-brand-grey">
                  {appointment.service}
                </td>

                <td className="whitespace-nowrap px-5 py-4 text-brand-grey">
                  {appointment.date}
                </td>

                <td className="px-5 py-4">
                  <span
                    className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${statusStyles[appointment.status as keyof typeof statusStyles]}`}
                  >
                    {appointment.status}
                  </span>
                </td>

                <td className="px-5 py-4">
                  <button
                    type="button"
                    className="font-medium text-primary hover:underline"
                  >
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="border-t border-border px-5 py-4">
        <p className="text-xs text-brand-grey">
          Showing {appointments.length} sample appointment requests
        </p>
      </div>
    </section>
  );
}
