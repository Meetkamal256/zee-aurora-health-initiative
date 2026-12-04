"use client";

interface ProfessionalFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  operationalStatus: string;
  onOperationalStatusChange: (value: string) => void;
}

export default function ProfessionalFilters({
  search,
  onSearchChange,
  operationalStatus,
  onOperationalStatusChange,
}: ProfessionalFiltersProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      {/* Search */}
      <div className="flex-1">
        <label htmlFor="professional-search" className="sr-only">
          Search professionals
        </label>
        
        <input
          id="professional-search"
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search by name, job title or specialty..."
          className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary"
        />
      </div>
      
      {/* Operational status */}
      <div className="w-full sm:w-48">
        <label htmlFor="operational-status" className="sr-only">
          Filter by operational status
        </label>
        
        <select
          id="operational-status"
          value={operationalStatus}
          onChange={(event) => onOperationalStatusChange(event.target.value)}
          className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary"
        >
          <option value="ALL">All operational statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>
    </div>
  );
}
