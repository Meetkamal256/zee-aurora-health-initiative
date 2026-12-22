"use client";

const statuses = [
  { label: "All", value: "ALL" },
  { label: "Requested", value: "REQUESTED" },
  { label: "Under Review", value: "UNDER_REVIEW" },
  { label: "Awaiting Response", value: "PROPOSAL_SENT" },
  { label: "Confirmed", value: "CONFIRMED" },
  { label: "Completed", value: "COMPLETED" },
  { label: "Cancelled", value: "CANCELLED" },
] as const;

export type AppointmentStatusFilter = (typeof statuses)[number]["value"];

interface AppointmentStatusTabsProps {
  activeStatus: AppointmentStatusFilter;
  statusCounts: Record<string, number>;
  onStatusChange: (status: AppointmentStatusFilter) => void;
}

export default function AppointmentStatusTabs({
  activeStatus,
  statusCounts,
  onStatusChange,
}: AppointmentStatusTabsProps) {
  return (
    <div
      className="flex gap-6 overflow-x-auto border-b border-border"
      role="tablist"
      aria-label="Filter appointments by status"
    >
      {statuses.map((status) => {
        const isActive = activeStatus === status.value;
        const count = statusCounts[status.value] ?? 0;

        return (
          <button
            key={status.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onStatusChange(status.value)}
            className={`flex shrink-0 items-center gap-2 border-b-2 px-1 py-3 text-sm font-medium transition-colors ${
              isActive
                ? "border-primary text-primary"
                : "border-transparent text-brand-grey hover:text-foreground"
            }`}
          >
            <span>{status.label}</span>

            <span
              className={`rounded-full px-2 py-0.5 text-xs ${
                isActive
                  ? "bg-primary/10 text-primary"
                  : "bg-muted text-brand-grey"
              }`}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
