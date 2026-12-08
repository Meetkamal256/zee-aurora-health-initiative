"use client";

import { useMemo, useState } from "react";

import Pagination from "../../components/pagination";

import CreateServiceCategoryForm from "./create-service-category-form";
import ServiceCategoryStatusTabs, {
  type CategoryStatus,
} from "./service-category-status-tabs";
import ServiceCategoriesTable from "./service-categories-table";

type ServiceCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  isActive: boolean;
  sortOrder: number;
  _count: {
    services: number;
  };
};

interface ServiceCategoriesListProps {
  categories: ServiceCategory[];
}

export default function ServiceCategoriesList({
  categories,
}: ServiceCategoriesListProps) {
  const [activeStatus, setActiveStatus] = useState<CategoryStatus>("ALL");
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [showCreateForm, setShowCreateForm] = useState(false);

  const filteredCategories = useMemo(() => {
    return categories.filter((category) => {
      const matchesStatus =
        activeStatus === "ALL" ||
        (activeStatus === "ACTIVE" && category.isActive) ||
        (activeStatus === "INACTIVE" && !category.isActive);

      const searchTerm = search.trim().toLowerCase();

      const matchesSearch =
        !searchTerm ||
        category.name.toLowerCase().includes(searchTerm) ||
        category.slug.toLowerCase().includes(searchTerm) ||
        category.description?.toLowerCase().includes(searchTerm);

      return matchesStatus && matchesSearch;
    });
  }, [categories, activeStatus, search]);

  const totalItems = filteredCategories.length;
  const totalPages = Math.ceil(totalItems / pageSize);

  const paginatedCategories = filteredCategories.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  function handleStatusChange(status: CategoryStatus) {
    setActiveStatus(status);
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

  function handleCloseCreateForm() {
    setShowCreateForm(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setShowCreateForm((current) => !current)}
          className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white transition hover:bg-secondary/90"
        >
          {showCreateForm ? "Close form" : "Add category"}
        </button>
      </div>

      {showCreateForm && (
        <CreateServiceCategoryForm onCancel={handleCloseCreateForm} />
      )}

      <ServiceCategoryStatusTabs
        activeStatus={activeStatus}
        onStatusChange={handleStatusChange}
      />

      <div>
        <label htmlFor="category-search" className="sr-only">
          Search service categories
        </label>

        <input
          id="category-search"
          type="search"
          value={search}
          onChange={(event) => handleSearchChange(event.target.value)}
          placeholder="Search categories by name, slug or description..."
          className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary"
        />
      </div>

      <ServiceCategoriesTable categories={paginatedCategories} />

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
