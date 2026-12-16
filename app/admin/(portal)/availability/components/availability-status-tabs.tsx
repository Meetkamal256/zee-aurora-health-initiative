"use client";

type ScheduleStatus = "ALL" | "ACTIVE" | "INACTIVE";

interface AvailabilityStatusTabsProps {
  availability: {
    isActive: boolean;
  }[];
  activeStatus: ScheduleStatus;
  onStatusChange: (status: ScheduleStatus) => void;
}

export default function AvailabilityStatusTabs({
  availability,
  activeStatus,
  onStatusChange,
}: AvailabilityStatusTabsProps) {
  const counts = {
    ALL: availability.length,
    ACTIVE: availability.filter((record) => record.isActive).length,
    INACTIVE: availability.filter((record) => !record.isActive).length,
  };
  
  const tabs: { label: string; value: ScheduleStatus }[] = [
    { label: "All Schedules", value: "ALL" },
    { label: "Active", value: "ACTIVE" },
    { label: "Inactive", value: "INACTIVE" },
  ];
  
  return (
    <div className="flex flex-wrap gap-2 border-b border-border">
      {tabs.map((tab) => {
        const isSelected = activeStatus === tab.value;
        
        return (
          <button
            key={tab.value}
            type="button"
            onClick={() => onStatusChange(tab.value)}
            aria-pressed={isSelected}
            className={`-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
              isSelected
                ? "border-primary text-primary"
                : "border-transparent text-brand-grey hover:border-secondary hover:text-foreground"
            }`}
          >
            {tab.label}
            
            <span
              className={`rounded-full px-2 py-0.5 text-xs ${
                isSelected
                  ? "bg-primary/10 text-primary"
                  : "bg-muted text-brand-grey"
              }`}
            >
              {counts[tab.value]}
            </span>
          </button>
        );
      })}
    </div>
  );
}
