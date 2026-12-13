import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FiArrowLeft } from "react-icons/fi";

import { hasAdminPermission, requireAdminSession } from "@/lib/auth/session";

import AdminHeader from "../../components/admin-header";
import AdminLoading from "../../components/admin-loading";

import { getServiceCategoryOptions } from "../data/get-service-category-options";
import CreateHealthcareServiceForm from "../components/create-healthcare-service-form";

async function CreateHealthcareServiceContent() {
  const session = await requireAdminSession();

  const [categories, canManageRequirements] = await Promise.all([
    getServiceCategoryOptions(),
    hasAdminPermission({
      services: ["manageRequirements"],
    }),
  ]);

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
          <div className="flex justify-end">
            <Link
              href="/admin/services"
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
            >
              <FiArrowLeft size={16} />
              Back to Services
            </Link>
          </div>

          <div>
            <h2 className="text-2xl font-semibold text-foreground">
              Create Healthcare Service
            </h2>

            <p className="mt-2 text-sm text-muted-foreground">
              Add a healthcare service and configure its basic information,
              appointment settings, pricing, and professional credential
              requirements.
            </p>
          </div>

          <CreateHealthcareServiceForm
            categories={categories}
            canManageRequirements={canManageRequirements}
          />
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
