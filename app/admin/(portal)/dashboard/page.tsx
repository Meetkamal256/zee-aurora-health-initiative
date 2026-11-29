import { Suspense } from "react";

import { requireAdminSession } from "@/lib/auth/session";
import AdminHeader from "../components/admin-header";
import AdminLoading from "../components/admin-loading";

async function AdminDashboardContent() {
  const session = await requireAdminSession();
  
  return (
    <main className="min-h-screen bg-muted">
      <AdminHeader
        title="Dashboard"
        user={{
          name: session.user.name,
          role: session.user.role ?? "user",
        }}
      />
      
      <div className="p-6 lg:p-8">
        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-foreground">
            Welcome back, {session.user.name}
          </h2>
          
          <p className="mt-2 text-sm text-brand-grey">
            Here's an overview of your healthcare administration activities.
          </p>
        </section>
      </div>
    </main>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AdminDashboardContent />
    </Suspense>
  );
}
