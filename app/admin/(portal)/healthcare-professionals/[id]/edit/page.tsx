import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";

import { FaArrowLeft } from "react-icons/fa";

import {
  hasAdminPermissionForRole,
  requireAdminSession,
} from "@/lib/auth/session";

import AdminHeader from "../../../components/admin-header";
import AdminLoading from "../../../components/admin-loading";
import { ProfessionalProfileEditForm } from "../../components/professional-profile-edit-form";
import { getProfessionalById } from "../../data/get-professional-by-id";

interface ProfessionalProfileEditPageProps {
  params: Promise<{ id: string }>;
}

type AdminRole =
  | "superadmin"
  | "admin"
  | "appointmentManager"
  | "contentManager";

async function ProfessionalProfileEditContent({
  params,
}: ProfessionalProfileEditPageProps) {
  const { id } = await params;
  
  const session = await requireAdminSession();
  const role = session.user.role as AdminRole;
  
  const canUpdateProfile = await hasAdminPermissionForRole(role, {
    professionals: ["update"],
  });
  
  if (!canUpdateProfile) {
    notFound();
  }
  
  const professional = await getProfessionalById(id);
  
  if (!professional) {
    notFound();
  }
  
  const canUploadImage = await hasAdminPermissionForRole(role, {
    professionals: ["update"],
    media: ["upload"],
  });
  
  const fullName = `${professional.firstName} ${professional.lastName}`;
  
  return (
    <main className="min-h-screen bg-muted">
      <AdminHeader
        title="Edit Healthcare Professional"
        user={{
          name: session.user.name,
          role: session.user.role ?? "user",
        }}
      />
      
      <div className="p-6 lg:p-8">
        <div className="mx-auto max-w-4xl">
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-foreground">
                Edit {fullName}
              </h2>
              
              <p className="mt-2 text-sm text-brand-grey">
                Update this healthcare professional&apos;s profile information.
              </p>
            </div>
            
            <Link
              href={`/admin/healthcare-professionals/${professional.id}`}
              className="inline-flex w-fit items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-brand-secondary hover:bg-brand-secondary hover:text-brand-white! focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              <FaArrowLeft size={14} />
              Back to professional details
            </Link>
          </div>
          
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8">
            <ProfessionalProfileEditForm
              professional={{
                id: professional.id,
                firstName: professional.firstName,
                lastName: professional.lastName,
                jobTitle: professional.jobTitle,
                email: professional.email,
                phone: professional.phone,
                specialty: professional.specialty,
                bio: professional.bio,
                image: professional.image,
              }}
              canUploadImage={canUploadImage}
            />
          </div>
        </div>
      </div>
    </main>
  );
}

export default function ProfessionalProfileEditPage({
  params,
}: ProfessionalProfileEditPageProps) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <ProfessionalProfileEditContent params={params} />
    </Suspense>
  );
}
