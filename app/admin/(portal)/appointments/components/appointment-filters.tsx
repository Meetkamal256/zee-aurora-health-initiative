"use client";

import { FiCalendar, FiSearch, FiX } from "react-icons/fi";

interface AppointmentFilterService {
  id: string;
  name: string;
}

interface AppointmentFiltersProps {
  search: string;
  service: string;
  date: string;
  services: AppointmentFilterService[];
  onSearchChange: (value: string) => void;
  onServiceChange: (value: string) => void;
  onDateChange: (value: string) => void;
  onClear: () => void;
}

export default function AppointmentFilters({
  search,
  service,
  date,
  services,
  onSearchChange,
  onServiceChange,
  onDateChange,
  onClear,
}: AppointmentFiltersProps) {
  const hasFilters = search !== "" || service !== "" || date !== "";

  return (
    <section className="rounded-xl border border-border bg-brand-white p-5 shadow-sm">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
        <div className="flex-1">
          <label
            htmlFor="appointment-search"
            className="mb-2 block text-sm font-medium text-foreground"
          >
            Search appointments
          </label>

          <div className="relative">
            <FiSearch
              className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-grey"
              size={18}
            />

            <input
              id="appointment-search"
              type="search"
              placeholder="Search by name, reference, email or phone..."
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              className="w-full rounded-lg border border-border bg-brand-white py-3 pl-10 pr-4 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10"
            />
          </div>
        </div>

        <div className="w-full lg:w-56">
          <label
            htmlFor="appointment-service"
            className="mb-2 block text-sm font-medium text-foreground"
          >
            Healthcare Service
          </label>

          <select
            id="appointment-service"
            value={service}
            onChange={(event) => onServiceChange(event.target.value)}
            className="w-full rounded-lg border border-border bg-brand-white px-3 py-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10"
          >
            <option value="">All Services</option>

            {services.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </div>

        <div className="w-full lg:w-52">
          <label
            htmlFor="appointment-date"
            className="mb-2 block text-sm font-medium text-foreground"
          >
            Preferred Date
          </label>

          <div className="relative">
            <FiCalendar
              className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-grey"
              size={17}
            />

            <input
              id="appointment-date"
              type="date"
              value={date}
              onChange={(event) => onDateChange(event.target.value)}
              className="w-full rounded-lg border border-border bg-brand-white py-3 pl-10 pr-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onClear}
          disabled={!hasFilters}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-border px-4 py-3 text-sm font-medium text-brand-grey transition hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
        >
          <FiX size={16} />
          Clear filters
        </button>
      </div>
    </section>
  );
}
