import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";

import { FaArrowLeft } from "react-icons/fa";

import {
  hasAdminPermissionForRole,
  requireAdminSession,
} from "@/lib/auth/session";

import AdminHeader from "../../../components/admin-header";
import AdminLoading from "../../../components/admin-loading";

import AvailabilityExceptionForm from "../../components/availability-exception-form";
import { updateAvailabilityException } from "../../actions/update-availability-exception";
import { getAvailabilityExceptionEditData } from "../../data/get-availability-exception-edit-data";

type AdminRole =
  | "superadmin"
  | "admin"
  | "appointmentManager"
  | "contentManager";

interface EditAvailabilityExceptionPageProps {
  params: Promise<{ id: string }>;
}

async function EditAvailabilityExceptionContent({ id }: { id: string }) {
  const session = await requireAdminSession();
  const role = session.user.role as AdminRole;

  const canUpdateException = await hasAdminPermissionForRole(role, {
    availabilityExceptions: ["update"],
  });

  if (!canUpdateException) {
    notFound();
  }

  const formData = await getAvailabilityExceptionEditData(id);

  if (!formData) {
    notFound();
  }

  const { exception } = formData;

  const scope = exception.professionalId
    ? "PROFESSIONAL"
    : exception.locationId
      ? "LOCATION"
      : "ORGANISATION";

  const professionalName = exception.professional
    ? `${exception.professional.firstName} ${exception.professional.lastName}`
    : null;

  const locationName = exception.location?.name ?? null;

  const locationAddress = exception.location
    ? [
        exception.location.city,
        exception.location.state,
        exception.location.country,
      ]
        .filter(Boolean)
        .join(", ")
    : null;

  return (
    <main className="min-h-screen bg-muted">
      <AdminHeader
        title="Edit Availability Exception"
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
                Edit Availability Exception
              </h2>

              <p className="mt-2 text-sm leading-relaxed text-brand-grey">
                Update the exception period, reason or additional information.
                The original scope and affected parties cannot be changed.
              </p>
            </div>

            <Link
              href={`/admin/availability-exceptions/${exception.id}`}
              className="inline-flex w-fit shrink-0 items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-brand-secondary hover:bg-brand-secondary hover:text-brand-white! focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              <FaArrowLeft size={14} />
              Back to Exception Details
            </Link>
          </div>

          <div className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6 lg:p-8">
            <AvailabilityExceptionForm
              professionals={formData.professionals}
              locations={formData.locations}
              initialValues={{
                exceptionId: exception.id,
                scope,
                type: exception.type,
                professionalId: exception.professionalId,
                professionalName,
                locationId: exception.locationId,
                locationName,
                locationAddress,
                isAllDay: exception.isAllDay,
                startAt: exception.startAt,
                endAt: exception.endAt,
                notes: exception.notes,
              }}
              onUpdate={updateAvailabilityException}
            />
          </div>
        </div>
      </div>
    </main>
  );
}

function EditAvailabilityExceptionFallback() {
  return <AdminLoading />;
}

export default async function EditAvailabilityExceptionPage({
  params,
}: EditAvailabilityExceptionPageProps) {
  const { id } = await params;

  return (
    <Suspense fallback={<EditAvailabilityExceptionFallback />}>
      <EditAvailabilityExceptionContent id={id} />
    </Suspense>
  );
}
