"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import ProfessionalStatusTabs from "./professional-status-tabs";
import ProfessionalFilters from "./professional-filters";
import ProfessionalsTable from "./professionals-table";
import Pagination from "../../components/pagination";

type ProfileStatus = "ALL" | "PENDING" | "APPROVED" | "REJECTED";

type Professional = {
  id: string;
  firstName: string;
  lastName: string;
  jobTitle: string;
  specialty: string | null;
  image: string | null;
  profileStatus: "PENDING" | "APPROVED" | "REJECTED";
  operationalStatus: "ACTIVE" | "INACTIVE";
  showOnWebsite: boolean;
};

interface ProfessionalsListProps {
  professionals: Professional[];
}

export default function ProfessionalsList({
  professionals,
}: ProfessionalsListProps) {
  const [activeStatus, setActiveStatus] = useState<ProfileStatus>("ALL");
  const [search, setSearch] = useState("");
  const [operationalStatus, setOperationalStatus] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filteredProfessionals = useMemo(() => {
    return professionals.filter((professional) => {
      const matchesProfileStatus =
        activeStatus === "ALL" || professional.profileStatus === activeStatus;

      const matchesOperationalStatus =
        operationalStatus === "ALL" ||
        professional.operationalStatus === operationalStatus;

      const searchTerm = search.trim().toLowerCase();

      const matchesSearch =
        !searchTerm ||
        `${professional.firstName} ${professional.lastName}`
          .toLowerCase()
          .includes(searchTerm) ||
        professional.jobTitle.toLowerCase().includes(searchTerm) ||
        professional.specialty?.toLowerCase().includes(searchTerm);

      return matchesProfileStatus && matchesOperationalStatus && matchesSearch;
    });
  }, [professionals, activeStatus, operationalStatus, search]);

  const totalItems = filteredProfessionals.length;
  const totalPages = Math.ceil(totalItems / pageSize);

  const paginatedProfessionals = filteredProfessionals.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  function handleStatusChange(status: ProfileStatus) {
    setActiveStatus(status);
    setCurrentPage(1);
  }

  function handleSearchChange(value: string) {
    setSearch(value);
    setCurrentPage(1);
  }

  function handleOperationalStatusChange(value: string) {
    setOperationalStatus(value);
    setCurrentPage(1);
  }

  function handlePageSizeChange(value: number) {
    setPageSize(value);
    setCurrentPage(1);
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Link
          href="/admin/healthcare-professionals/new"
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-brand-white! transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <span aria-hidden="true">+</span>
          Add Healthcare Professional
        </Link>
      </div>

      <ProfessionalStatusTabs
        activeStatus={activeStatus}
        onStatusChange={handleStatusChange}
      />
      
      <ProfessionalFilters
        search={search}
        onSearchChange={handleSearchChange}
        operationalStatus={operationalStatus}
        onOperationalStatusChange={handleOperationalStatusChange}
      />

      <ProfessionalsTable professionals={paginatedProfessionals} />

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
