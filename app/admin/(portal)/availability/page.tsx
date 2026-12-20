import { Suspense } from "react";
import { notFound } from "next/navigation";

import { hasAdminPermission, requireAdminSession } from "@/lib/auth/session";

import AdminHeader from "../components/admin-header";
import AdminLoading from "../components/admin-loading";

import { getAvailability } from "./data/get-availability";
import AvailabilityList from "./components/availability-list";

async function AvailabilityContent() {
  const session = await requireAdminSession();

  const [availability, canCreate, canUpdate, canDeactivate] = await Promise.all(
    [
      getAvailability(),
      hasAdminPermission({ availability: ["create"] }),
      hasAdminPermission({ availability: ["update"] }),
      hasAdminPermission({ availability: ["deactivate"] }),
    ],
  );

  if (!availability) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-muted">
      <AdminHeader
        title="Availability"
        user={{
          name: session.user.name,
          role: session.user.role ?? "user",
        }}
      />

      <div className="p-6 lg:p-8">
        <div>
          <h2 className="text-2xl font-semibold text-foreground">
            Availability
          </h2>

          <p className="mt-2 text-sm text-brand-grey">
            Manage healthcare professionals&apos; schedules, working hours and
            appointment availability.
          </p>
        </div>

        <section className="mt-8">
          <AvailabilityList
            availability={availability}
            canCreate={canCreate}
            canUpdate={canUpdate}
            canDeactivate={canDeactivate}
          />
        </section>
      </div>
    </main>
  );
}

export default function AvailabilityPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AvailabilityContent />
    </Suspense>
  );
}
