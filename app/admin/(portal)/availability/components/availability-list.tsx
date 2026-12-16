"use client";

import { useMemo, useState } from "react";

import AvailabilityStatusTabs from "./availability-status-tabs";
import AvailabilityFilters from "./availability-filters";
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
}

type ScheduleStatus = "ALL" | "ACTIVE" | "INACTIVE";

export default function AvailabilityList({
  availability,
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

      <div className="rounded-xl border border-border bg-background p-5">
        <p className="text-sm text-brand-grey">
          {totalItems} availability{" "}
          {totalItems === 1 ? "schedule" : "schedules"} found.
        </p>
      </div>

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
