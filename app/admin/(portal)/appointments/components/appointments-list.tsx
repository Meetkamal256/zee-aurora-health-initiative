"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import Pagination from "../../components/pagination";
import AppointmentFilters from "./appointment-filters";
import AppointmentStatusTabs, {
  type AppointmentStatusFilter,
} from "./appointment-status-tabs";
import AppointmentsTable, { type Appointment } from "./appointments-table";

interface AppointmentFilterService {
  id: string;
  name: string;
}

interface AppointmentsListProps {
  appointments: Appointment[];
  services: AppointmentFilterService[];
  totalItems: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
  statusCounts: Record<string, number>;
  filters: {
    search: string;
    status: string;
    serviceId: string;
    date: string;
  };
}

export default function AppointmentsList({
  appointments,
  services,
  totalItems,
  totalPages,
  currentPage,
  pageSize,
  statusCounts,
  filters,
}: AppointmentsListProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState(filters.search);

  // Keep the search input synchronised with server-provided filters.
  useEffect(() => {
    setSearch(filters.search);
  }, [filters.search]);

  // Update the URL while preserving other active filters.
  function updateQuery(updates: Record<string, string | number | null>) {
    const params = new URLSearchParams(searchParams.toString());

    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === "") {
        params.delete(key);
      } else {
        params.set(key, String(value));
      }
    });

    const queryString = params.toString();

    startTransition(() => {
      router.replace(queryString ? `${pathname}?${queryString}` : pathname, {
        scroll: false,
      });
    });
  }

  // Debounce search to avoid a request for every keystroke.
  useEffect(() => {
    if (search === filters.search) {
      return;
    }

    const timeout = setTimeout(() => {
      updateQuery({
        search,
        page: null,
      });
    }, 350);

    return () => clearTimeout(timeout);
  }, [search, filters.search]);

  function handleStatusChange(status: AppointmentStatusFilter) {
    updateQuery({
      status: status === "ALL" ? null : status,
      page: null,
    });
  }

  function handleSearchChange(value: string) {
    setSearch(value);
  }

  function handleServiceChange(value: string) {
    updateQuery({
      serviceId: value,
      page: null,
    });
  }

  function handleDateChange(value: string) {
    updateQuery({
      date: value,
      page: null,
    });
  }

  function handleClearFilters() {
    setSearch("");

    updateQuery({
      search: null,
      serviceId: null,
      date: null,
      page: null,
    });
  }

  function handlePageChange(page: number) {
    updateQuery({
      page: page === 1 ? null : page,
    });
  }

  function handlePageSizeChange(size: number) {
    updateQuery({
      pageSize: size === 10 ? null : size,
      page: null,
    });
  }

  return (
    <div className={`space-y-4 ${isPending ? "opacity-70" : ""}`}>
      <AppointmentStatusTabs
        activeStatus={filters.status as AppointmentStatusFilter}
        statusCounts={statusCounts}
        onStatusChange={handleStatusChange}
      />

      <AppointmentFilters
        search={search}
        service={filters.serviceId}
        date={filters.date}
        services={services}
        onSearchChange={handleSearchChange}
        onServiceChange={handleServiceChange}
        onDateChange={handleDateChange}
        onClear={handleClearFilters}
      />

      <AppointmentsTable appointments={appointments} />

      <Pagination
        currentPage={currentPage}
        totalPages={Math.max(1, totalPages)}
        totalItems={totalItems}
        pageSize={pageSize}
        onPageChange={handlePageChange}
        onPageSizeChange={handlePageSizeChange}
      />
    </div>
  );
}
