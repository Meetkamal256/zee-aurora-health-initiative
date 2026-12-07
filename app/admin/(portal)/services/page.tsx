import { Suspense } from "react";
import { notFound } from "next/navigation";

import { requireAdminSession } from "@/lib/auth/session";

import AdminHeader from "../components/admin-header";
import AdminLoading from "../components/admin-loading";

import { getServiceCategories } from "./data/get-service-categories";
import ServiceCategoriesList from "./components/service-categories-list";

async function HealthcareServicesContent() {
  const session = await requireAdminSession();

  const categories = await getServiceCategories();

  if (!categories) {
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

      <div className="p-6 lg:p-8">
        <div>
          <h2 className="text-2xl font-semibold text-foreground">
            Healthcare Services
          </h2>

          <p className="mt-2 text-sm text-brand-grey">
            Manage healthcare service categories and the services offered by the
            initiative.
          </p>
        </div>

        <section className="mt-8">
          <ServiceCategoriesList categories={categories} />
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
