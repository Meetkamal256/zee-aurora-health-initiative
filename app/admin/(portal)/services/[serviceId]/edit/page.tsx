import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { requireAdminSession, hasAdminPermission } from "@/lib/auth/session";

import AdminHeader from "../../../components/admin-header";
import AdminLoading from "../../../components/admin-loading";
import EditHealthcareServiceForm from "../../components/edit-healthcare-service-form";
import ServiceCredentialRequirements from "../../components/service-credential-requirements";

import { getHealthcareServiceForEdit } from "../../data/get-healthcare-service-for-edit";
import { getServiceEditCategoryOptions } from "../../data/get-service-edit-category-options";
import { FiArrowLeft } from "react-icons/fi";

interface EditHealthcareServicePageProps {
  params: Promise<{
    serviceId: string;
  }>;
}

async function EditHealthcareServicePageContent({
  params,
}: EditHealthcareServicePageProps) {
  const { serviceId } = await params;

  const session = await requireAdminSession();

  const canUpdateServices = await hasAdminPermission({
    services: ["update"],
  });

  if (!canUpdateServices) {
    notFound();
  }

  const canManageRequirements = await hasAdminPermission({
    services: ["manageRequirements"],
  });

  const service = await getHealthcareServiceForEdit(serviceId);

  if (!service) {
    notFound();
  }

  const categories = await getServiceEditCategoryOptions(service.categoryId);

  if (!categories) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-muted">
      <AdminHeader
        title="Edit Healthcare Service"
        user={{
          name: session.user.name,
          role: session.user.role ?? "user",
        }}
      />

      <div className="p-6 lg:p-8">
        <div className="flex justify-end">
          <Link
            href="/admin/services"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
          >
            <FiArrowLeft size={16} />
            Back to Services
          </Link>
        </div>
        <div className="mx-auto max-w-4xl space-y-6">
          <div>
            <h2 className="text-2xl font-semibold text-foreground">
              Edit Healthcare Service
            </h2>

            <p className="mt-2 text-sm text-muted-foreground">
              Update the information and configuration for {service.name}.
            </p>
          </div>

          <EditHealthcareServiceForm
            service={service}
            categories={categories}
          />
          
          <ServiceCredentialRequirements
            key={JSON.stringify(service.credentialRequirementGroups)}
            serviceId={service.id}
            initialGroups={service.credentialRequirementGroups}
            canManageRequirements={canManageRequirements}
          />
        </div>
      </div>
    </main>
  );
}

export default function EditHealthcareServicePage({
  params,
}: EditHealthcareServicePageProps) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <EditHealthcareServicePageContent params={params} />
    </Suspense>
  );
  
}