"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import Pagination from "../../components/pagination";

import HealthcareServicesTable from "./healthcare-services-table";

type HealthcareService = {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  image: string | null;
  defaultDurationMinutes: number | null;
  pricingType:
    | "FIXED_PRICE"
    | "STARTING_PRICE"
    | "PRICE_ON_REQUEST"
    | "NO_PRICE_DISPLAY";
  priceAmount: string | null;
  currency: string;
  eligibilityStatus: "PENDING_REVIEW" | "APPROVED" | "REJECTED";
  isActive: boolean;
  acceptsAppointments: boolean;
  sortOrder: number;
  category: {
    id: string;
    name: string;
    isActive: boolean;
  };
  _count: {
    professionals: number;
  };
};

type ServiceStatus = "ALL" | "ACTIVE" | "INACTIVE";

type ReviewStatus = "ALL" | "PENDING_REVIEW" | "APPROVED" | "REJECTED";

interface HealthcareServicesListProps {
  services: HealthcareService[];
  canReviewServices: boolean;
  canEditServices: boolean;
  canManageServiceStatus: boolean;
  canManageAppointmentAcceptance: boolean;
}

export default function HealthcareServicesList({
  services,
  canReviewServices,
  canEditServices,
  canManageServiceStatus,
  canManageAppointmentAcceptance,
}: HealthcareServicesListProps) {
  const [activeStatus, setActiveStatus] = useState<ServiceStatus>("ALL");
  const [reviewStatus, setReviewStatus] = useState<ReviewStatus>("ALL");
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const router = useRouter();

  const filteredServices = useMemo(() => {
    return services.filter((service) => {
      const matchesStatus =
        activeStatus === "ALL" ||
        (activeStatus === "ACTIVE" && service.isActive) ||
        (activeStatus === "INACTIVE" && !service.isActive);

      const matchesReviewStatus =
        reviewStatus === "ALL" || service.eligibilityStatus === reviewStatus;

      const searchTerm = search.trim().toLowerCase();

      const matchesSearch =
        !searchTerm ||
        service.name.toLowerCase().includes(searchTerm) ||
        service.slug.toLowerCase().includes(searchTerm) ||
        service.shortDescription?.toLowerCase().includes(searchTerm) ||
        service.category.name.toLowerCase().includes(searchTerm);

      return matchesStatus && matchesReviewStatus && matchesSearch;
    });
  }, [services, activeStatus, reviewStatus, search]);

  const totalItems = filteredServices.length;
  const totalPages = Math.ceil(totalItems / pageSize);

  const paginatedServices = filteredServices.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  function handleStatusChange(status: ServiceStatus) {
    setActiveStatus(status);
    setCurrentPage(1);
  }

  function handleReviewStatusChange(status: ReviewStatus) {
    setReviewStatus(status);
    setCurrentPage(1);
  }

  function handleSearchChange(value: string) {
    setSearch(value);
    setCurrentPage(1);
  }

  function handlePageSizeChange(value: number) {
    setPageSize(value);
    setCurrentPage(1);
  }

  return (
    <div className="space-y-6">
      {/* Add Service Button */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => router.push("/admin/services/new")}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-brand-white transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          Add service
        </button>
      </div>

      {/* Active / Inactive Filters */}
      <div>
        <p className="mb-2 text-sm font-medium text-foreground">
          Service Status
        </p>

        <div className="flex flex-wrap gap-2">
          {(["ALL", "ACTIVE", "INACTIVE"] as const).map((status) => {
            const isSelected = activeStatus === status;

            return (
              <button
                key={status}
                type="button"
                onClick={() => handleStatusChange(status)}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                  isSelected
                    ? "bg-primary text-white"
                    : "border border-border bg-background text-brand-grey hover:bg-muted"
                }`}
              >
                {status === "ALL"
                  ? "All"
                  : status === "ACTIVE"
                    ? "Active"
                    : "Inactive"}
              </button>
            );
          })}
        </div>
      </div>

      {/* Eligibility Review Filters */}
      <div>
        <p className="mb-2 text-sm font-medium text-foreground">
          Eligibility Review
        </p>

        <div className="flex flex-wrap gap-2">
          {(["ALL", "PENDING_REVIEW", "APPROVED", "REJECTED"] as const).map(
            (status) => {
              const isSelected = reviewStatus === status;

              const labels: Record<ReviewStatus, string> = {
                ALL: "All reviews",
                PENDING_REVIEW: "Pending review",
                APPROVED: "Approved",
                REJECTED: "Rejected",
              };

              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => handleReviewStatusChange(status)}
                  className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                    isSelected
                      ? "bg-primary text-white"
                      : "border border-border bg-background text-brand-grey hover:bg-muted"
                  }`}
                >
                  {labels[status]}
                </button>
              );
            },
          )}
        </div>
      </div>

      {/* Search */}
      <div>
        <label htmlFor="healthcare-service-search" className="sr-only">
          Search healthcare services
        </label>

        <input
          id="healthcare-service-search"
          type="search"
          value={search}
          onChange={(event) => handleSearchChange(event.target.value)}
          placeholder="Search services by name, slug, description or category..."
          className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary"
        />
      </div>

      {/* Healthcare Services Table */}
      <HealthcareServicesTable
        services={paginatedServices}
        canReviewServices={canReviewServices}
        canEditServices={canEditServices}
        canManageServiceStatus={canManageServiceStatus}
        canManageAppointmentAcceptance={canManageAppointmentAcceptance}
      />

      {/* Pagination */}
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
