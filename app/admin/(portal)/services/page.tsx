import { Suspense } from "react";
import { notFound } from "next/navigation";

import { requireAdminSession, hasAdminPermission } from "@/lib/auth/session";

import AdminHeader from "../components/admin-header";
import AdminLoading from "../components/admin-loading";

import { getServiceCategories } from "./data/get-service-categories";
import { getHealthcareServices } from "./data/get-healthcare-services";

import ServiceCategoriesList from "./components/service-categories-list";
import HealthcareServicesList from "./components/healthcare-services-list";

async function HealthcareServicesContent() {
  const session = await requireAdminSession();
  
  const [
    categories,
    services,
    canReviewServices,
    canEditServices,
    canManageServiceStatus,
    canManageAppointmentAcceptance
  ] = await Promise.all([
    getServiceCategories(),
    getHealthcareServices(),
    hasAdminPermission({
      services: ["review"],
    }),
    hasAdminPermission({
      services: ["update"],
    }),
    hasAdminPermission({
      services: ["deactivate"],
    }),
    hasAdminPermission({
      services: ["manageAppointmentAcceptance"],
    }),
  ]);
  
  if (!categories || !services) {
    notFound();
  }
  
  return (
    <main className="min-h-screen bg-muted">
      <AdminHeader
        title="Healthcare Services"
        user={{
          name: session.user.name,
          role: session.user.role ?? "user",
        }}
      />

      <div className="space-y-12 p-6 lg:p-8">
        <div>
          <h2 className="text-2xl font-semibold text-foreground">
            Healthcare Services
          </h2>

          <p className="mt-2 text-sm text-brand-grey">
            Manage healthcare service categories and the individual services
            offered by the initiative.
          </p>
        </div>

        {/* Service Categories */}
        <section>
          <div className="mb-6">
            <h3 className="text-xl font-semibold text-foreground">
              Service Categories
            </h3>

            <p className="mt-2 text-sm text-brand-grey">
              Organise and manage the care categories offered by the initiative.
            </p>
          </div>

          <ServiceCategoriesList categories={categories} />
        </section>

        {/* Individual Healthcare Services */}
        <section>
          <div className="mb-6">
            <h3 className="text-xl font-semibold text-foreground">
              Individual Healthcare Services
            </h3>

            <p className="mt-2 text-sm text-brand-grey">
              Manage individual bookable services and their operational
              settings.
            </p>
          </div>

          <HealthcareServicesList
            services={services}
            canReviewServices={canReviewServices}
            canEditServices={canEditServices}
            canManageServiceStatus={canManageServiceStatus}
            canManageAppointmentAcceptance={canManageAppointmentAcceptance}
          />
        </section>
      </div>
    </main>
  );
}

export default function HealthcareServicesPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <HealthcareServicesContent />
    </Suspense>
  );
}
