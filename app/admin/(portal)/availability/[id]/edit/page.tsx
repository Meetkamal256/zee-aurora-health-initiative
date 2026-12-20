import { Suspense } from "react";
import { notFound } from "next/navigation";

import { hasAdminPermission, requireAdminSession } from "@/lib/auth/session";

import AdminHeader from "../../../components/admin-header";
import AdminLoading from "../../../components/admin-loading";
import AvailabilityEditForm from "../../components/availability-edit-form";
import { getAvailabilityById } from "../../data/get-availability-by-id";
import { getAvailabilityProfessionals } from "../../data/get-availability-professionals";

type AvailabilityEditPageProps = {
  params: Promise<{
    id: string;
  }>;
};

async function AvailabilityEditContent({ params }: AvailabilityEditPageProps) {
  const session = await requireAdminSession();

  const canUpdateAvailability = await hasAdminPermission({
    availability: ["update"],
  });

  if (!canUpdateAvailability) {
    notFound();
  }

  const { id } = await params;

  const [availability, professionals] = await Promise.all([
    getAvailabilityById(id),
    getAvailabilityProfessionals(),
  ]);

  if (!availability || !professionals) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-muted">
      <AdminHeader
        title="Edit Availability"
        user={{
          name: session.user.name,
          role: session.user.role ?? "user",
        }}
      />

      <div className="p-6 lg:p-8">
        <div>
          <h2 className="text-2xl font-semibold text-foreground">
            Edit Availability Schedule
          </h2>

          <p className="mt-2 text-sm text-brand-grey">
            Update the schedule details and working hours for a healthcare
            professional.
          </p>
        </div>

        <section className="mt-8 rounded-xl border border-border bg-background p-6 lg:p-8">
          <AvailabilityEditForm
            availability={availability}
            professionals={professionals}
          />
        </section>
      </div>
    </main>
  );
}

export default function AvailabilityEditPage({
  params,
}: AvailabilityEditPageProps) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AvailabilityEditContent params={params} />
    </Suspense>
  );
}
