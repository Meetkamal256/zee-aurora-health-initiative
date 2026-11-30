"use client";

import { useState } from "react";

const statuses = [
  { label: "All", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Confirmed", value: "confirmed" },
  { label: "Cancelled", value: "cancelled" },
] as const;

export default function AppointmentStatusTabs() {
  const [activeStatus, setActiveStatus] = useState("all");
  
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
            onClick={() => setActiveStatus(status.value)}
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
