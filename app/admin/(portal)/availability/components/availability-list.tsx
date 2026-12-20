"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { FiPlus } from "react-icons/fi";

import AvailabilityStatusTabs from "./availability-status-tabs";
import AvailabilityFilters from "./availability-filters";
import AvailabilityTable from "./availability-table";
import Pagination from "../../components/pagination";

type AvailabilityRecord = {
  id: string;
  mode: "IN_PERSON" | "HOME_VISIT" | "VIRTUAL";
  dayOfWeek:
    | "MONDAY"
    | "TUESDAY"
    | "WEDNESDAY"
    | "THURSDAY"
    | "FRIDAY"
    | "SATURDAY"
    | "SUNDAY";
  startTime: Date;
  endTime: Date;
  effectiveFrom: Date | null;
  effectiveUntil: Date | null;
  isActive: boolean;
  professional: {
    id: string;
    firstName: string;
    lastName: string;
    jobTitle: string;
    specialty: string | null;
    operationalStatus: "ACTIVE" | "INACTIVE";
    profileStatus: "PENDING" | "APPROVED" | "REJECTED";
  };
  professionalLocation: {
    id: string;
    isActive: boolean;
    location: {
      id: string;
      name: string;
      type: string;
      city: string;
      state: string;
      country: string;
      isActive: boolean;
    };
  } | null;
};

interface AvailabilityListProps {
  availability: AvailabilityRecord[];
  canCreate: boolean;
  canUpdate: boolean;
  canDeactivate: boolean;
}

type ScheduleStatus = "ALL" | "ACTIVE" | "INACTIVE";

export default function AvailabilityList({
  availability,
  canCreate,
  canUpdate,
  canDeactivate,
}: AvailabilityListProps) {
  const [activeStatus, setActiveStatus] = useState<ScheduleStatus>("ALL");
  const [search, setSearch] = useState("");
  const [appointmentMode, setAppointmentMode] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filteredAvailability = useMemo(() => {
    return availability.filter((record) => {
      const matchesStatus =
        activeStatus === "ALL" ||
        (activeStatus === "ACTIVE" && record.isActive) ||
        (activeStatus === "INACTIVE" && !record.isActive);

      const matchesMode =
        appointmentMode === "ALL" || record.mode === appointmentMode;

      const searchTerm = search.trim().toLowerCase();

      const professionalName = `${record.professional.firstName} ${record.professional.lastName}`;

      const matchesSearch =
        !searchTerm ||
        professionalName.toLowerCase().includes(searchTerm) ||
        record.professional.jobTitle.toLowerCase().includes(searchTerm) ||
        record.professional.specialty?.toLowerCase().includes(searchTerm) ||
        record.professionalLocation?.location.name
          .toLowerCase()
          .includes(searchTerm);

      return matchesStatus && matchesMode && matchesSearch;
    });
  }, [availability, activeStatus, appointmentMode, search]);

  const totalItems = filteredAvailability.length;
  const totalPages = Math.ceil(totalItems / pageSize);

  const paginatedAvailability = filteredAvailability.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  function handleStatusChange(status: ScheduleStatus) {
    setActiveStatus(status);
    setCurrentPage(1);
  }

  function handleSearchChange(value: string) {
    setSearch(value);
    setCurrentPage(1);
  }

  function handleModeChange(value: string) {
    setAppointmentMode(value);
    setCurrentPage(1);
  }

  function handlePageSizeChange(value: number) {
    setPageSize(value);
    setCurrentPage(1);
  }

  return (
    <div className="space-y-6">
      {canCreate && (
        <div className="flex justify-end">
          <Link
            href="/admin/availability/new"
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-brand-white! transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <FiPlus className="h-4 w-4" aria-hidden="true" />
            Create Availability
          </Link>
        </div>
      )}

      <AvailabilityStatusTabs
        availability={availability}
        activeStatus={activeStatus}
        onStatusChange={handleStatusChange}
      />

      <AvailabilityFilters
        search={search}
        onSearchChange={handleSearchChange}
        appointmentMode={appointmentMode}
        onModeChange={handleModeChange}
      />

      <AvailabilityTable
        availability={paginatedAvailability}
        canUpdate={canUpdate}
        canDeactivate={canDeactivate}
      />
      
      {totalItems > 0 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={handlePageSizeChange}
        />
      )}
    </div>
  );
}
