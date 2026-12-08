import { Suspense } from "react";
import { notFound } from "next/navigation";

import { requireAdminSession } from "@/lib/auth/session";

import AdminHeader from "../../components/admin-header";
import AdminLoading from "../../components/admin-loading";

import { getServiceCategoryOptions } from "../data/get-service-category-options";
import CreateHealthcareServiceForm from "../components/create-healthcare-service-form";

async function CreateHealthcareServiceContent() {
  const session = await requireAdminSession();
  const categories = await getServiceCategoryOptions();

  if (!categories) {
    notFound();
  }

  return (
    <>
      <AdminHeader
        title="Create Healthcare Service"
        user={{
          name: session.user.name,
          role: session.user.role ?? "user",
        }}
      />

      <main className="min-h-screen bg-muted p-6 lg:p-8">
        <div className="mx-auto max-w-5xl space-y-6">
          <div>
            <h2 className="text-2xl font-semibold text-foreground">
              Create Healthcare Service
            </h2>
            
            <p className="mt-2 text-sm text-muted-foreground">
              Add a healthcare service and configure its basic information,
              appointment settings, and pricing.
            </p>
          </div>
          
          <CreateHealthcareServiceForm categories={categories} />
        </div>
      </main>
    </>
  );
}

export default function NewHealthcareServicePage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <CreateHealthcareServiceContent />
    </Suspense>
  );
}
