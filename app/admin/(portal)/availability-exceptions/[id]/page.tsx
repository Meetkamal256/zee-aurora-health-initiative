import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  FiArrowLeft,
  FiCalendar,
  FiClock,
  FiUser,
  FiFileText,
  FiXCircle,
} from "react-icons/fi";

import { requireAdminSession } from "@/lib/auth/session";
import AdminHeader from "../../components/admin-header";
import { getAvailabilityExceptionById } from "../data/get-availability-exception-by-id";

interface AvailabilityExceptionDetailsPageProps {
  params: Promise<{ id: string }>;
}

const exceptionTypeLabels: Record<string, string> = {
  ANNUAL_LEAVE: "Annual Leave",
  SICK_LEAVE: "Sick Leave",
  TRAINING: "Training",
  PERSONAL: "Personal",
  ORGANISATION_CLOSURE: "Organisation Closure",
  OTHER: "Other",
};

const locationTypeLabels: Record<string, string> = {
  CLINIC: "Clinic",
  HOSPITAL: "Hospital",
  HEALTHCARE_CENTRE: "Healthcare Centre",
  OTHER: "Other",
};

function formatDate(date: Date | string) {
  return new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Lagos",
  });
}

function formatDateTime(date: Date | string) {
  return new Date(date).toLocaleString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Africa/Lagos",
  });
}

function formatTime(date: Date | string) {
  return new Date(date).toLocaleTimeString("en-GB", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Africa/Lagos",
  });
}

function DetailItem({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  return (
    <div>
      <p className="text-xs font-medium text-brand-grey">{label}</p>
      <p className="mt-2 wrap-break-word text-sm text-foreground">
        {value || "Not provided"}
      </p>
    </div>
  );
}

function AvailabilityExceptionDetails({
  exception,
}: {
  exception: NonNullable<
    Awaited<ReturnType<typeof getAvailabilityExceptionById>>
  >;
}) {
  const isCancelled = exception.status === "CANCELLED";

  const scope = exception.professionalId
    ? "Professional-specific"
    : exception.locationId
      ? "Location-wide"
      : "Organisation-wide";

  const professionalName = exception.professional
    ? `${exception.professional.firstName} ${exception.professional.lastName}`
    : null;

  const locationAddress = exception.location
    ? [
        exception.location.addressLine1,
        exception.location.addressLine2,
        exception.location.city,
        exception.location.state,
        exception.location.country,
      ]
        .filter(Boolean)
        .join(", ")
    : null;

  // All-day exceptions store the end as the next midnight.
  // Display the inclusive final calendar date instead.
  const inclusiveEndDate = exception.isAllDay
    ? new Date(new Date(exception.endAt).getTime() - 24 * 60 * 60 * 1000)
    : new Date(exception.endAt);

  return (
    <div className="space-y-6">
      {/* Exception overview */}
      <section className="rounded-xl border border-border bg-background p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-medium text-brand-grey">
              Availability Exception
            </p>

            <h3 className="mt-2 text-xl font-semibold text-foreground">
              {exceptionTypeLabels[exception.type] ?? exception.type}
            </h3>

            <p className="mt-1 text-sm text-brand-grey">{scope}</p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  isCancelled
                    ? "bg-muted text-brand-grey"
                    : "bg-success-muted text-success"
                }`}
              >
                {isCancelled ? "Cancelled" : "Active"}
              </span>

              <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                {exception.isAllDay ? "All Day" : "Specific Hours"}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-6 border-t border-border pt-6">
          <DetailItem
            label="Notes"
            value={exception.notes || "No additional notes provided."}
          />
        </div>
      </section>

      {/* Affected parties */}
      <section className="rounded-xl border border-border bg-background p-6">
        <div className="mb-5 flex items-center gap-3">
          <FiUser className="text-primary" size={20} />

          <h3 className="text-lg font-semibold text-foreground">
            Affected Parties
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <DetailItem label="Scope" value={scope} />

          <DetailItem
            label="Healthcare Professional"
            value={
              professionalName ||
              (exception.professionalId
                ? "Professional information unavailable"
                : "All professionals within the selected scope")
            }
          />

          {exception.professional && (
            <>
              <DetailItem
                label="Job Title"
                value={exception.professional.jobTitle}
              />

              <DetailItem
                label="Specialty"
                value={exception.professional.specialty}
              />

              <DetailItem
                label="Professional Email"
                value={exception.professional.email}
              />

              <DetailItem
                label="Professional Phone"
                value={exception.professional.phone}
              />
            </>
          )}

          <DetailItem
            label="Healthcare Location"
            value={
              exception.location?.name ||
              (exception.locationId
                ? "Location information unavailable"
                : "All applicable locations")
            }
          />

          {exception.location && (
            <>
              <DetailItem
                label="Location Type"
                value={
                  locationTypeLabels[exception.location.type] ??
                  exception.location.type
                }
              />

              <div className="sm:col-span-2">
                <DetailItem label="Location Address" value={locationAddress} />
              </div>
            </>
          )}
        </div>
      </section>

      {/* Exception period */}
      <section className="rounded-xl border border-border bg-background p-6">
        <div className="mb-5 flex items-center gap-3">
          <FiCalendar className="text-primary" size={20} />

          <h3 className="text-lg font-semibold text-foreground">
            Exception Period
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <DetailItem
            label="Start Date"
            value={formatDate(exception.startAt)}
          />

          <DetailItem label="End Date" value={formatDate(inclusiveEndDate)} />

          <DetailItem
            label="Duration Type"
            value={exception.isAllDay ? "All Day" : "Specific Hours"}
          />
        </div>

        {!exception.isAllDay && (
          <div className="mt-6 grid grid-cols-1 gap-6 border-t border-border pt-6 sm:grid-cols-2">
            <div>
              <div className="mb-2 flex items-center gap-2 text-brand-grey">
                <FiClock size={15} />
                <p className="text-xs font-medium">Start Time</p>
              </div>

              <p className="text-sm text-foreground">
                {formatTime(exception.startAt)}
              </p>
            </div>

            <div>
              <div className="mb-2 flex items-center gap-2 text-brand-grey">
                <FiClock size={15} />
                <p className="text-xs font-medium">End Time</p>
              </div>

              <p className="text-sm text-foreground">
                {formatTime(exception.endAt)}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Record information */}
      <section className="rounded-xl border border-border bg-background p-6">
        <div className="mb-5 flex items-center gap-3">
          <FiFileText className="text-primary" size={20} />

          <h3 className="text-lg font-semibold text-foreground">
            Record Information
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <DetailItem label="Created By" value={exception.createdBy.name} />

          <DetailItem label="Creator Email" value={exception.createdBy.email} />

          <DetailItem
            label="Date Created"
            value={formatDateTime(exception.createdAt)}
          />

          <DetailItem
            label="Last Updated"
            value={formatDateTime(exception.updatedAt)}
          />
        </div>

        {isCancelled && (
          <div className="mt-6 border-t border-border pt-6">
            <div className="mb-5 flex items-center gap-3">
              <FiXCircle className="text-brand-secondary" size={20} />

              <h4 className="text-base font-semibold text-foreground">
                Cancellation Information
              </h4>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <DetailItem
                label="Cancelled By"
                value={exception.cancelledBy?.name}
              />

              <DetailItem
                label="Cancellation Date"
                value={
                  exception.cancelledAt
                    ? formatDateTime(exception.cancelledAt)
                    : "Not available"
                }
              />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

async function AvailabilityExceptionDetailsContent({ id }: { id: string }) {
  const session = await requireAdminSession();
  const exception = await getAvailabilityExceptionById(id);

  if (!exception) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-muted">
      <AdminHeader
        title="Availability Exception Details"
        user={{
          name: session.user.name,
          role: session.user.role ?? "user",
        }}
      />

      <div className="p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-4xl">
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-foreground">
                Availability Exception Details
              </h2>

              <p className="mt-2 text-sm text-brand-grey">
                View the details and affected parties for this availability
                exception.
              </p>
            </div>

            <Link
              href="/admin/availability-exceptions"
              className="inline-flex w-fit shrink-0 items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-brand-secondary hover:bg-brand-secondary hover:text-brand-white! focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              <FiArrowLeft size={14} />
              Back to Availability Exceptions
            </Link>
          </div>

          <AvailabilityExceptionDetails exception={exception} />
        </div>
      </div>
    </main>
  );
}

function AvailabilityExceptionDetailsFallback() {
  return (
    <main className="min-h-screen bg-muted">
      <div className="p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-4xl space-y-6">
          <div className="h-8 w-64 animate-pulse rounded-lg bg-border" />
          <div className="h-40 animate-pulse rounded-xl bg-background" />
          <div className="h-56 animate-pulse rounded-xl bg-background" />
          <div className="h-48 animate-pulse rounded-xl bg-background" />
        </div>
      </div>
    </main>
  );
}

export default async function AvailabilityExceptionDetailsPage({
  params,
}: AvailabilityExceptionDetailsPageProps) {
  const { id } = await params;

  return (
    <Suspense fallback={<AvailabilityExceptionDetailsFallback />}>
      <AvailabilityExceptionDetailsContent id={id} />
    </Suspense>
  );
}
