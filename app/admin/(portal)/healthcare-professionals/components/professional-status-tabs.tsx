  "use client";

  type ProfileStatus = "ALL" | "PENDING" | "APPROVED" | "REJECTED";

  interface ProfessionalStatusTabsProps {
    activeStatus: ProfileStatus;
    onStatusChange: (status: ProfileStatus) => void;
  }

  const statuses: { label: string; value: ProfileStatus }[] = [
    { label: "All", value: "ALL" },
    { label: "Pending", value: "PENDING" },
    { label: "Approved", value: "APPROVED" },
    { label: "Rejected", value: "REJECTED" },
  ];

  export default function ProfessionalStatusTabs({
    activeStatus,
    onStatusChange,
  }: ProfessionalStatusTabsProps) {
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
