import { notFound } from "next/navigation";

import { requireAdminSession, hasAdminPermission } from "@/lib/auth/session";

import AdminHeader from "../../../components/admin-header";
import EditHealthcareServiceForm from "../../components/edit-healthcare-service-form";

import { getHealthcareServiceForEdit } from "../../data/get-healthcare-service-for-edit";
import { getServiceEditCategoryOptions } from "../../data/get-service-edit-category-options";

interface EditHealthcareServicePageProps {
  params: Promise<{
    serviceId: string;
  }>;
}

export default async function EditHealthcareServicePage({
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
        <div className="mx-auto max-w-4xl">
          <div className="mb-8">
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
        </div>
      </div>
    </main>
  );
}
