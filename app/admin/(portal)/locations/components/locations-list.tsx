"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import Pagination from "../../components/pagination";
import LocationsTable from "./locations-table";


type HealthcareLocation = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  type: "CLINIC" | "HOSPITAL" | "HEALTHCARE_CENTRE" | "OTHER";
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  country: string;
  postalCode: string | null;
  phone: string | null;
  email: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  _count: {
    professionals: number;
    appointments: number;
    trainingSessions: number;
  };
};

type LocationStatus = "ALL" | "ACTIVE" | "INACTIVE";

type LocationType =
  | "ALL"
  | "CLINIC"
  | "HOSPITAL"
  | "HEALTHCARE_CENTRE"
  | "OTHER";

interface LocationsListProps {
  locations: HealthcareLocation[];
  canCreateLocations: boolean;
  canEditLocations: boolean;
  canManageLocationStatus: boolean;
}

export default function LocationsList({
  locations,
  canCreateLocations,
  canEditLocations,
  canManageLocationStatus,
}: LocationsListProps) {
  const [activeStatus, setActiveStatus] = useState<LocationStatus>("ALL");
  const [locationType, setLocationType] = useState<LocationType>("ALL");
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const router = useRouter();

  const filteredLocations = useMemo(() => {
    return locations.filter((location) => {
      const matchesStatus =
        activeStatus === "ALL" ||
        (activeStatus === "ACTIVE" && location.isActive) ||
        (activeStatus === "INACTIVE" && !location.isActive);

      const matchesType =
        locationType === "ALL" || location.type === locationType;

      const searchTerm = search.trim().toLowerCase();

      const matchesSearch =
        !searchTerm ||
        location.name.toLowerCase().includes(searchTerm) ||
        location.slug.toLowerCase().includes(searchTerm) ||
        location.addressLine1.toLowerCase().includes(searchTerm) ||
        location.addressLine2?.toLowerCase().includes(searchTerm) ||
        location.city.toLowerCase().includes(searchTerm) ||
        location.state.toLowerCase().includes(searchTerm) ||
        location.country.toLowerCase().includes(searchTerm) ||
        location.postalCode?.toLowerCase().includes(searchTerm);

      return matchesStatus && matchesType && matchesSearch;
    });
  }, [locations, activeStatus, locationType, search]);

  const totalItems = filteredLocations.length;
  const totalPages = Math.ceil(totalItems / pageSize);

  const paginatedLocations = filteredLocations.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  function handleStatusChange(status: LocationStatus) {
    setActiveStatus(status);
    setCurrentPage(1);
  }

  function handleTypeChange(type: LocationType) {
    setLocationType(type);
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

  const locationTypes: {
    value: LocationType;
    label: string;
  }[] = [
    { value: "ALL", label: "All types" },
    { value: "CLINIC", label: "Clinic" },
    { value: "HOSPITAL", label: "Hospital" },
    { value: "HEALTHCARE_CENTRE", label: "Healthcare centre" },
    { value: "OTHER", label: "Other" },
  ];

  return (
    <div className="space-y-6">
      {/* Add Location Button */}
      {canCreateLocations && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => router.push("/admin/locations/new")}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-brand-white transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Add location
          </button>
        </div>
      )}

      {/* Active / Inactive Filters */}
      <div>
        <p className="mb-2 text-sm font-medium text-foreground">
          Location Status
        </p>

        <div className="flex flex-wrap gap-2">
          {(["ALL", "ACTIVE", "INACTIVE"] as const).map((status) => {
            const isSelected = activeStatus === status;

            return (
              <button
                key={status}
                type="button"
                onClick={() => handleStatusChange(status)}
                aria-pressed={isSelected}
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

      {/* Location Type Filters */}
      <div>
        <p className="mb-2 text-sm font-medium text-foreground">
          Location Type
        </p>

        <div className="flex flex-wrap gap-2">
          {locationTypes.map((type) => {
            const isSelected = locationType === type.value;

            return (
              <button
                key={type.value}
                type="button"
                onClick={() => handleTypeChange(type.value)}
                aria-pressed={isSelected}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                  isSelected
                    ? "bg-primary text-white"
                    : "border border-border bg-background text-brand-grey hover:bg-muted"
                }`}
              >
                {type.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Search */}
      <div>
        <label htmlFor="healthcare-location-search" className="sr-only">
          Search healthcare locations
        </label>

        <input
          id="healthcare-location-search"
          type="search"
          value={search}
          onChange={(event) => handleSearchChange(event.target.value)}
          placeholder="Search by name, slug, address, city, state or country..."
          className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary"
        />
      </div>

      {/* Healthcare Locations Table */}
      <LocationsTable
        locations={paginatedLocations}
        canEditLocations={canEditLocations}
        canManageLocationStatus={canManageLocationStatus}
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
