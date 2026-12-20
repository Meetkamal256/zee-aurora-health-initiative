import { Suspense } from "react";
import { notFound } from "next/navigation";

import { hasAdminPermission, requireAdminSession } from "@/lib/auth/session";

import AdminHeader from "../components/admin-header";
import AdminLoading from "../components/admin-loading";

import { getAvailabilityExceptions } from "./data/get-availability-exceptions";
import AvailabilityExceptionsList from "./components/availability-exceptions-list";

interface AvailabilityExceptionsPageProps {
  searchParams: Promise<{
    page?: string;
    pageSize?: string;
    search?: string;
    status?: string;
    scope?: string;
    type?: string;
  }>;
}

async function AvailabilityExceptionsContent({
  searchParams,
}: AvailabilityExceptionsPageProps) {
  const session = await requireAdminSession();
  const params = await searchParams;

  const page = Number(params.page);

  const pageSize = Number(params.pageSize);

  const [exceptionsData, canCreate, canUpdate, canCancel] = await Promise.all([
    getAvailabilityExceptions({
      page: Number.isInteger(page) && page > 0 ? page : 1,
      pageSize: Number.isInteger(pageSize) ? pageSize : 10,
      search: params.search,
      status: params.status as
        | "ALL"
        | "UPCOMING"
        | "ONGOING"
        | "PAST"
        | "CANCELLED",
      scope: params.scope as
        | "ALL"
        | "ORGANISATION"
        | "LOCATION"
        | "PROFESSIONAL",
      type: params.type as
        | "ALL"
        | "ANNUAL_LEAVE"
        | "SICK_LEAVE"
        | "TRAINING"
        | "PERSONAL"
        | "ORGANISATION_CLOSURE"
        | "OTHER",
    }),

    hasAdminPermission({
      availabilityExceptions: ["create"],
    }),

    hasAdminPermission({
      availabilityExceptions: ["update"],
    }),

    hasAdminPermission({
      availabilityExceptions: ["cancel"],
    }),
  ]);

  if (!exceptionsData) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-muted">
      <AdminHeader
        title="Availability Exceptions"
        user={{
          name: session.user.name,
          role: session.user.role ?? "user",
        }}
      />

      <div className="p-6 lg:p-8">
        <div>
          <h2 className="text-2xl font-semibold text-foreground">
            Availability Exceptions
          </h2>

          <p className="mt-2 text-sm text-brand-grey">
            Manage temporary changes to healthcare professionals&apos;
            availability, including leave, training, personal commitments and
            healthcare location closures.
          </p>
        </div>

        <section className="mt-8">
          <AvailabilityExceptionsList
            data={exceptionsData}
            canCreate={canCreate}
            canUpdate={canUpdate}
            canCancel={canCancel}
          />
        </section>
      </div>
    </main>
  );
}

export default function AvailabilityExceptionsPage({
  searchParams,
}: AvailabilityExceptionsPageProps) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AvailabilityExceptionsContent searchParams={searchParams} />
    </Suspense>
  );
}
