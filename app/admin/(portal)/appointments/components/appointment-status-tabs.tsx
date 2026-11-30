"use client";

const statuses = [
  { label: "All", value: "all" },
  { label: "Pending", value: "Pending" },
  { label: "Under Review", value: "Under Review" },
  { label: "Confirmed", value: "Confirmed" },
  { label: "Rescheduled", value: "Rescheduled" },
  { label: "Cancelled", value: "Cancelled" },
  { label: "Completed", value: "Completed" },
] as const;

export type AppointmentStatusFilter = (typeof statuses)[number]["value"];

interface AppointmentStatusTabsProps {
  activeStatus: AppointmentStatusFilter;
  onStatusChange: (status: AppointmentStatusFilter) => void;
}

export default function AppointmentStatusTabs({
  activeStatus,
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
        
        return (
          <button
            key={status.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onStatusChange(status.value)}
            className={`shrink-0 border-b-2 px-1 py-3 text-sm font-medium transition-colors ${
              isActive
                ? "border-primary text-primary"
                : "border-transparent text-brand-grey hover:text-foreground"
            }`}
          >
            {status.label}
          </button>
        );
      })}
    </div>
  );
}
