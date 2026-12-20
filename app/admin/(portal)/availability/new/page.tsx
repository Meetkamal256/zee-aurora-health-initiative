import { Suspense } from "react";
import { notFound } from "next/navigation";

import { hasAdminPermission, requireAdminSession } from "@/lib/auth/session";

import AdminHeader from "../../components/admin-header";
import AdminLoading from "../../components/admin-loading";

import AvailabilityForm from "../components/availability-form";
import { getAvailabilityProfessionals } from "../data/get-availability-professionals";

async function NewAvailabilityContent() {
  const session = await requireAdminSession();

  const canCreateAvailability = await hasAdminPermission({
    availability: ["create"],
  });

  if (!canCreateAvailability) {
    notFound();
  }

  const professionals = await getAvailabilityProfessionals();

  if (!professionals) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-muted">
      <AdminHeader
        title="Create Availability"
        user={{
          name: session.user.name,
          role: session.user.role ?? "user",
        }}
      />

      <div className="px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto w-full max-w-4xl">
          <div className="mb-6">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              Create Availability Schedule
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-brand-grey">
              Set up working hours and appointment availability for a healthcare
              professional. You can configure different schedules for
              appointment modes and days of the week.
            </p>
          </div>

          <div className="rounded-xl border border-border bg-background p-5 shadow-sm sm:p-6 lg:p-8">
            <AvailabilityForm professionals={professionals} />
          </div>
        </div>
      </div>
    </main>
  );
}

export default function NewAvailabilityPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <NewAvailabilityContent />
    </Suspense>
  );
}
