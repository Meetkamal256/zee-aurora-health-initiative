const enquiries = [
  {
    id: "ENQ-001",
    name: "Aisha Mohammed",
    subject: "Community Health Screening",
    date: "29 Nov 2026",
    status: "New",
  },
  {
    id: "ENQ-002",
    name: "Usman Ibrahim",
    subject: "Healthcare Partnership",
    date: "28 Nov 2026",
    status: "In Progress",
  },
  {
    id: "ENQ-003",
    name: "Maryam Bello",
    subject: "Diabetes Awareness Programme",
    date: "27 Nov 2026",
    status: "Resolved",
  },
  {
    id: "ENQ-004",
    name: "Abdullahi Yusuf",
    subject: "General Healthcare Enquiry",
    date: "26 Nov 2026",
    status: "New",
  },
  {
    id: "ENQ-005",
    name: "Fatima Sani",
    subject: "Volunteer Opportunities",
    date: "25 Nov 2026",
    status: "In Progress",
  },
];

const statusStyles = {
  New: "bg-info-muted text-info",
  "In Progress": "bg-warning-muted text-warning",
  Resolved: "bg-success-muted text-success",
};

export default function RecentEnquiries() {
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-brand-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-border p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-foreground">
            Recent Enquiries
          </h3>

          <p className="mt-1 text-sm text-brand-grey">
            The latest enquiries received by ZAHI (sample data).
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
        <table className="w-full min-w-150 text-left text-sm">
          <thead className="bg-muted text-xs uppercase text-brand-grey">
            <tr>
              <th className="px-5 py-4 font-medium">Enquirer</th>
              <th className="px-5 py-4 font-medium">Subject</th>
              <th className="px-5 py-4 font-medium">Date</th>
              <th className="px-5 py-4 font-medium">Status</th>
              <th className="px-5 py-4 font-medium">Action</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-border">
            {enquiries.map((enquiry) => (
              <tr
                key={enquiry.id}
                className="transition-colors hover:bg-muted/50"
              >
                <td className="whitespace-nowrap px-5 py-4 font-medium text-foreground">
                  {enquiry.name}
                </td>

                <td className="whitespace-nowrap px-5 py-4 text-brand-grey">
                  {enquiry.subject}
                </td>

                <td className="whitespace-nowrap px-5 py-4 text-brand-grey">
                  {enquiry.date}
                </td>

                <td className="px-5 py-4">
                  <span
                    className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${statusStyles[enquiry.status as keyof typeof statusStyles]}`}
                  >
                    {enquiry.status}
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
          Showing {enquiries.length} sample enquiries
        </p>
      </div>
    </section>
  );
}
