import { Suspense } from "react";
import { notFound } from "next/navigation";

import { hasAdminPermission, requireAdminSession } from "@/lib/auth/session";

import AdminHeader from "../../components/admin-header";
import AdminLoading from "../../components/admin-loading";

import AppointmentForm from "../components/appointment-form";
import { getAppointmentFormData } from "../data/get-appointment-form-data";

async function NewAppointmentContent() {
  const session = await requireAdminSession();

  const canCreateAppointment = await hasAdminPermission({
    appointments: ["create"],
  });
  
  if (!canCreateAppointment) {
    notFound();
  }

  const formData = await getAppointmentFormData();

  if (!formData) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-muted">
      <AdminHeader
        title="Create Appointment"
        user={{
          name: session.user.name,
          role: session.user.role ?? "user",
        }}
      />

      <div className="px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto w-full max-w-4xl">
          <div className="mb-6">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              Create Appointment Request
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-brand-grey">
              Record an appointment request on behalf of a patient. The request
              will be added to the appointments list for review and processing.
            </p>
          </div>

          <div className="rounded-xl border border-border bg-background p-5 shadow-sm sm:p-6 lg:p-8">
            <AppointmentForm
              services={formData.services}
              locations={formData.locations}
            />
          </div>
        </div>
      </div>
    </main>
  );
}

export default function NewAppointmentPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <NewAppointmentContent />
    </Suspense>
  );
}
