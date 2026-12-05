import { Suspense } from "react";
import { notFound } from "next/navigation";

import { requireAdminSession } from "@/lib/auth/session";

import AdminHeader from "../components/admin-header";
import AdminLoading from "../components/admin-loading";

import { getProfessionals } from "./data/get-professionals";
import ProfessionalsList from "./components/professionals-list";

async function HealthcareProfessionalsContent() {
  const session = await requireAdminSession();
  
  const professionals = await getProfessionals();
  
  if (!professionals) {
    notFound();
  }
  
  return (
    <main className="min-h-screen bg-muted">
      <AdminHeader
        title="Healthcare Professionals"
        user={{
          name: session.user.name,
          role: session.user.role ?? "user",
        }}
      />
      
      <div className="p-6 lg:p-8">
        <div>
          <h2 className="text-2xl font-semibold text-foreground">
            Healthcare Professionals
          </h2>
          
          <p className="mt-2 text-sm text-brand-grey">
            Manage healthcare professional profiles, credentials and operational
            information.
          </p>
        </div>
        
        <section className="mt-8">
          <ProfessionalsList professionals={professionals} />
        </section>
      </div>
    </main>
  );
}

export default function HealthcareProfessionalsPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <HealthcareProfessionalsContent />
    </Suspense>
  );
}
