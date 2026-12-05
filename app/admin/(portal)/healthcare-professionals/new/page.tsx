import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";

import { hasAdminPermission, requireAdminSession } from "@/lib/auth/session";

import AdminHeader from "../../components/admin-header";
import AdminLoading from "../../components/admin-loading";
import ProfessionalForm from "../components/professional-form";

async function NewHealthcareProfessionalContent() {
  const session = await requireAdminSession();

  const canCreate = await hasAdminPermission({
    professionals: ["create"],
  });
  
  if (!canCreate) {
    notFound();
  }
  
  return (
    <main className="min-h-screen bg-muted">
      <AdminHeader
        title="Add Healthcare Professional"
        user={{
          name: session.user.name,
          role: session.user.role ?? "user",
        }}
      />
      
      <div className="p-6 lg:p-8">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-foreground">
              Add Healthcare Professional
            </h2>
            
            <p className="mt-2 text-sm text-brand-grey">
              Create a new healthcare professional profile.
            </p>
          </div>
          
          <Link
            href="/admin/healthcare-professionals"
            className="inline-flex w-fit items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <span aria-hidden="true">←</span>
            Back to Professionals
          </Link>
        </div>
        
        <section className="mx-auto w-full max-w-4xl">
          <ProfessionalForm />
        </section>
      </div>
    </main>
  );
}

export default function NewHealthcareProfessionalPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <NewHealthcareProfessionalContent />
    </Suspense>
  );
}
