"use client";

export type CategoryStatus = "ALL" | "ACTIVE" | "INACTIVE";

interface ServiceCategoryStatusTabsProps {
  activeStatus: CategoryStatus;
  onStatusChange: (status: CategoryStatus) => void;
}

const statuses: { label: string; value: CategoryStatus }[] = [
  { label: "All", value: "ALL" },
  { label: "Active", value: "ACTIVE" },
  { label: "Inactive", value: "INACTIVE" },
];

export default function ServiceCategoryStatusTabs({
  activeStatus,
  onStatusChange,
}: ServiceCategoryStatusTabsProps) {
  return (
    <div className="flex flex-wrap gap-2 border-b border-border">
      {statuses.map((status) => {
        const isActive = activeStatus === status.value;

        return (
          <button
            key={status.value}
            type="button"
            onClick={() => onStatusChange(status.value)}
            className={`border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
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
