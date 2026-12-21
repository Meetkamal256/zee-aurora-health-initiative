"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useState } from "react";
import { FiEdit2, FiEye } from "react-icons/fi";

import { getAvailabilityExceptions } from "../data/get-availability-exceptions";

type AvailabilityExceptionsData = NonNullable<
  Awaited<ReturnType<typeof getAvailabilityExceptions>>
>;

interface AvailabilityExceptionsListProps {
  data: AvailabilityExceptionsData;
  canCreate: boolean;
  canUpdate: boolean;
  canCancel: boolean;
}

const statusTabs = [
  { value: "ALL", label: "All Exceptions", countKey: "ALL" },
  { value: "UPCOMING", label: "Upcoming", countKey: "UPCOMING" },
  { value: "ONGOING", label: "Ongoing", countKey: "ONGOING" },
  { value: "PAST", label: "Past", countKey: "PAST" },
  { value: "CANCELLED", label: "Cancelled", countKey: "CANCELLED" },
] as const;

const scopeOptions = [
  { value: "ALL", label: "All Scopes" },
  { value: "ORGANISATION", label: "Organisation-wide" },
  { value: "LOCATION", label: "Location-wide" },
  { value: "PROFESSIONAL", label: "Professional-specific" },
];

const typeOptions = [
  { value: "ALL", label: "All Types" },
  { value: "ANNUAL_LEAVE", label: "Annual Leave" },
  { value: "SICK_LEAVE", label: "Sick Leave" },
  { value: "TRAINING", label: "Training" },
  { value: "PERSONAL", label: "Personal" },
  { value: "ORGANISATION_CLOSURE", label: "Organisation Closure" },
  { value: "OTHER", label: "Other" },
];

function formatDate(date: Date | string) {
  return new Date(date).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Lagos",
  });
}

function formatDateTime(date: Date | string) {
  return new Date(date).toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Africa/Lagos",
  });
}

function formatExceptionPeriod(
  exception: AvailabilityExceptionsData["exceptions"][number],
) {
  if (exception.isAllDay) {
    const inclusiveEndDate = new Date(
      new Date(exception.endAt).getTime() - 24 * 60 * 60 * 1000,
    );

    return {
      start: formatDate(exception.startAt),
      end: formatDate(inclusiveEndDate),
    };
  }

  return {
    start: formatDateTime(exception.startAt),
    end: formatDateTime(exception.endAt),
  };
}

function getExceptionTypeLabel(type: string) {
  return type
    .split("_")
    .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
    .join(" ");
}

function getScopeLabel(
  exception: AvailabilityExceptionsData["exceptions"][number],
) {
  if (exception.professionalId) {
    return exception.location ? "Professional / Location" : "Professional";
  }

  if (exception.locationId) {
    return "Location";
  }

  return "Organisation";
}

function getStatusLabel(
  status: AvailabilityExceptionsData["exceptions"][number]["status"],
  startAt: Date | string,
  endAt: Date | string,
) {
  if (status === "CANCELLED") {
    return "Cancelled";
  }

  const now = new Date();
  const start = new Date(startAt);
  const end = new Date(endAt);

  if (start > now) {
    return "Upcoming";
  }

  if (end > now) {
    return "Ongoing";
  }

  return "Past";
}

function getStatusClasses(status: string) {
  switch (status) {
    case "Upcoming":
      return "bg-blue-50 text-blue-700";

    case "Ongoing":
      return "bg-orange-50 text-orange-700";

    case "Past":
      return "bg-gray-100 text-gray-600";

    case "Cancelled":
      return "bg-red-50 text-red-700";

    default:
      return "bg-gray-100 text-gray-600";
  }
}

export default function AvailabilityExceptionsList({
  data,
  canCreate,
  canUpdate,
}: AvailabilityExceptionsListProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(data.filters.search ?? "");

  const currentStatus = data.filters.status ?? "ALL";
  const currentScope = data.filters.scope ?? "ALL";
  const currentType = data.filters.type ?? "ALL";

  function updateQuery(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());

    Object.entries(updates).forEach(([key, value]) => {
      if (!value || value === "ALL") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    });

    // Reset pagination whenever a filter changes.
    if (!("page" in updates)) {
      params.delete("page");
    }

    const query = params.toString();

    router.push(query ? `${pathname}?${query}` : pathname);
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    updateQuery({
      search: search.trim() || null,
    });
  }

  function handlePageSizeChange(value: string) {
    updateQuery({
      pageSize: value === "10" ? null : value,
    });
  }

  const totalCount = data.totalItems;

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {statusTabs.map((tab) => (
          <div
            key={tab.value}
            className="rounded-xl border border-border bg-white p-4"
          >
            <p className="text-sm text-brand-grey">{tab.label}</p>

            <p className="mt-2 text-2xl font-semibold text-foreground">
              {data.statusCounts[tab.countKey]}
            </p>
          </div>
        ))}
      </div>

      {/* Status Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border">
        {statusTabs.map((tab) => {
          const isActive = currentStatus === tab.value;

          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => updateQuery({ status: tab.value })}
              className={`border-b-2 px-3 py-3 text-sm font-medium transition-colors ${
                isActive
                  ? "border-primary text-primary"
                  : "border-transparent text-brand-grey hover:border-gray-300 hover:text-foreground"
              }`}
            >
              {tab.label}
              <span className="ml-2 text-xs">
                ({data.statusCounts[tab.countKey]})
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-border bg-white p-4">
        <div className="flex flex-col gap-4">
          <form
            onSubmit={handleSearch}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search professionals, locations or notes..."
              className="min-h-11 flex-1 rounded-lg border border-border px-4 text-sm outline-none transition focus:border-primary"
            />

            <button
              type="submit"
              className="min-h-11 rounded-lg bg-primary px-5 text-sm font-medium text-white transition hover:bg-secondary"
            >
              Search
            </button>
          </form>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <select
              value={currentScope}
              onChange={(event) => updateQuery({ scope: event.target.value })}
              className="min-h-11 rounded-lg border border-border bg-white px-3 text-sm outline-none focus:border-primary"
              aria-label="Filter by scope"
            >
              {scopeOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <select
              value={currentType}
              onChange={(event) => updateQuery({ type: event.target.value })}
              className="min-h-11 rounded-lg border border-border bg-white px-3 text-sm outline-none focus:border-primary"
              aria-label="Filter by exception type"
            >
              {typeOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-white">
        <div className="flex flex-col gap-2 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-semibold text-foreground">
              Availability Exceptions
            </h3>

            <p className="mt-1 text-sm text-brand-grey">
              {totalCount} {totalCount === 1 ? "record" : "records"} found
            </p>
          </div>

          {canCreate && (
            <Link
              href="/admin/availability-exceptions/new"
              className="inline-flex min-h-10 items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white! transition hover:bg-secondary"
            >
              Create Exception
            </Link>
          )}
        </div>

        {data.exceptions.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <h4 className="font-medium text-foreground">
              No availability exceptions found
            </h4>

            <p className="mt-2 text-sm text-brand-grey">
              There are no records matching your current filters.
            </p>

            {canCreate && (
              <Link
                href="/admin/availability-exceptions/new"
                className="mt-5 inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white! transition hover:bg-secondary"
              >
                Create Exception
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-250 text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-brand-grey">
                  <tr>
                    <th className="px-5 py-4 font-medium">Exception</th>
                    <th className="px-5 py-4 font-medium">Scope</th>
                    <th className="px-5 py-4 font-medium">
                      Affected Professional / Location
                    </th>
                    <th className="px-5 py-4 font-medium">Period</th>
                    <th className="px-5 py-4 font-medium">Status</th>
                    <th className="px-5 py-4 font-medium">Created By</th>
                    <th className="px-5 py-4 text-right font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-border">
                  {data.exceptions.map((exception) => {
                    const status = getStatusLabel(
                      exception.status,
                      exception.startAt,
                      exception.endAt,
                    );

                    const period = formatExceptionPeriod(exception);

                    return (
                      <tr
                        key={exception.id}
                        className="transition-colors hover:bg-gray-50"
                      >
                        <td className="px-5 py-4">
                          <p className="font-medium text-foreground">
                            {getExceptionTypeLabel(exception.type)}
                          </p>

                          {exception.notes && (
                            <p className="mt-1 max-w-55 truncate text-xs text-brand-grey">
                              {exception.notes}
                            </p>
                          )}

                          {exception.isAllDay && (
                            <span className="mt-1 inline-block text-xs text-brand-grey">
                              All day
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-4 text-foreground">
                          {getScopeLabel(exception)}
                        </td>

                        <td className="px-5 py-4">
                          {exception.professional ? (
                            <div>
                              <p className="font-medium text-foreground">
                                {exception.professional.firstName}{" "}
                                {exception.professional.lastName}
                              </p>

                              {exception.professional.jobTitle && (
                                <p className="mt-1 text-xs text-brand-grey">
                                  {exception.professional.jobTitle}
                                </p>
                              )}

                              {exception.location && (
                                <p className="mt-1 text-xs text-brand-grey">
                                  {exception.location.name}
                                </p>
                              )}
                            </div>
                          ) : exception.location ? (
                            <div>
                              <p className="font-medium text-foreground">
                                {exception.location.name}
                              </p>

                              <p className="mt-1 text-xs text-brand-grey">
                                {[
                                  exception.location.city,
                                  exception.location.state,
                                  exception.location.country,
                                ]
                                  .filter(Boolean)
                                  .join(", ")}
                              </p>
                            </div>
                          ) : (
                            <span className="text-brand-grey">
                              All professionals and locations
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <p className="text-foreground">{period.start}</p>

                          <p className="mt-1 text-xs text-brand-grey">
                            to {period.end}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${getStatusClasses(status)}`}
                          >
                            {status}
                          </span>

                          {exception.cancelledAt && (
                            <p className="mt-1 text-xs text-brand-grey">
                              {formatDateTime(exception.cancelledAt)}
                            </p>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <p className="text-foreground">
                            {exception.createdBy.name}
                          </p>

                          <p className="mt-1 text-xs text-brand-grey">
                            {formatDate(exception.createdAt)}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-2">
                            <Link
                              href={`/admin/availability-exceptions/${exception.id}`}
                              title="View exception"
                              aria-label={`View ${getExceptionTypeLabel(exception.type)} exception`}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-brand-grey transition hover:border-primary hover:bg-primary/5 hover:text-primary"
                            >
                              <FiEye size={17} aria-hidden="true" />
                            </Link>

                            {canUpdate && exception.status === "ACTIVE" && (
                              <Link
                                href={`/admin/availability-exceptions/${exception.id}/edit`}
                                title="Edit exception"
                                aria-label={`Edit ${getExceptionTypeLabel(exception.type)} exception`}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-brand-grey transition hover:border-primary hover:bg-primary/5 hover:text-primary"
                              >
                                <FiEdit2 size={16} aria-hidden="true" />
                              </Link>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-4 border-t border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-sm text-brand-grey">
                <span>Rows per page:</span>

                <select
                  value={String(data.pageSize)}
                  onChange={(event) => handlePageSizeChange(event.target.value)}
                  className="rounded-md border border-border bg-white px-2 py-1.5 text-sm text-foreground outline-none focus:border-primary"
                  aria-label="Rows per page"
                >
                  <option value="10">10</option>
                  <option value="20">20</option>
                  <option value="50">50</option>
                </select>
              </div>

              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <p className="text-sm text-brand-grey">
                  Page {data.currentPage} of {data.totalPages}
                </p>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={data.currentPage <= 1}
                    onClick={() =>
                      updateQuery({
                        page: String(data.currentPage - 1),
                      })
                    }
                    className="rounded-lg border border-border px-3 py-2 text-sm text-foreground transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Previous
                  </button>

                  <button
                    type="button"
                    disabled={data.currentPage >= data.totalPages}
                    onClick={() =>
                      updateQuery({
                        page: String(data.currentPage + 1),
                      })
                    }
                    className="rounded-lg border border-border px-3 py-2 text-sm text-foreground transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
