"use client";

interface AvailabilityFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  appointmentMode: string;
  onModeChange: (value: string) => void;
}

export default function AvailabilityFilters({
  search,
  onSearchChange,
  appointmentMode,
  onModeChange,
}: AvailabilityFiltersProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="w-full sm:max-w-md">
        <label htmlFor="availability-search" className="sr-only">
          Search availability schedules
        </label>

        <input
          id="availability-search"
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search professional or location..."
          className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-brand-grey focus:border-primary focus:ring-1 focus:ring-primary"
        />
      </div>

      <div className="w-full sm:w-56">
        <label htmlFor="appointment-mode" className="sr-only">
          Filter by appointment mode
        </label>

        <select
          id="appointment-mode"
          value={appointmentMode}
          onChange={(event) => onModeChange(event.target.value)}
          className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-primary"
        >
          <option value="ALL">All Appointment Modes</option>
          <option value="IN_PERSON">In-person</option>
          <option value="HOME_VISIT">Home Visit</option>
          <option value="VIRTUAL">Virtual</option>
        </select>
      </div>
    </div>
  );
}
