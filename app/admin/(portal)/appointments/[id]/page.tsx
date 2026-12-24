import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";

import { FaArrowLeft } from "react-icons/fa";

import {
  hasAdminPermissionForRole,
  requireAdminSession,
} from "@/lib/auth/session";
import AdminHeader from "../../components/admin-header";
import AdminLoading from "../../components/admin-loading";
import { getAppointmentById } from "../data/get-appointment-by-id";
import { getAssignableProfessionals } from "../data/get-assignable-professionals";
import AppointmentDetails from "../components/appointment-details";

interface AppointmentDetailsPageProps {
  params: Promise<{ id: string }>;
}

type AdminRole =
  | "superadmin"
  | "admin"
  | "appointmentManager"
  | "contentManager";

async function AppointmentDetailsContent({
  params,
}: AppointmentDetailsPageProps) {
  const { id } = await params;

  const session = await requireAdminSession();
  const role = session.user.role as AdminRole;

  const canReadAppointments = await hasAdminPermissionForRole(role, {
    appointments: ["read"],
  });

  if (!canReadAppointments) {
    notFound();
  }

  const appointment = await getAppointmentById(id);

  if (!appointment) {
    notFound();
  }

  const canCancelAppointments = await hasAdminPermissionForRole(role, {
    appointments: ["cancel"],
  });

  const canStartReviewAppointments = await hasAdminPermissionForRole(role, {
    appointments: ["update"],
  });

  const canAssignAppointments = await hasAdminPermissionForRole(role, {
    appointments: ["assign"],
  });

  // Load candidates only when assignment is permitted and the appointment is eligible for review.
  const assignableProfessionals = canAssignAppointments
    ? await getAssignableProfessionals(id)
    : null;

  return (
    <main className="min-h-screen bg-muted">
      <AdminHeader
        title="Appointment Details"
        user={{
          name: session.user.name,
          role: session.user.role ?? "user",
        }}
      />

      <div className="p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-5xl">
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-foreground">
                Appointment {appointment.reference}
              </h2>

              <p className="mt-2 text-sm text-brand-grey">
                View this appointment&apos;s details, patient information, and
                activity history.
              </p>
            </div>

            <Link
              href="/admin/appointments"
              className="inline-flex w-fit shrink-0 items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-brand-secondary hover:bg-brand-secondary hover:text-brand-white! focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              <FaArrowLeft size={14} />
              Back to Appointments
            </Link>
          </div>

          <AppointmentDetails
            appointment={appointment}
            canCancel={canCancelAppointments}
            canStartReview={canStartReviewAppointments}
            canAssignProfessional={canAssignAppointments}
            assignableProfessionals={assignableProfessionals}
          />
        </div>
      </div>
    </main>
  );
}

export default function AppointmentDetailsPage({
  params,
}: AppointmentDetailsPageProps) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AppointmentDetailsContent params={params} />
    </Suspense>
  );
}
