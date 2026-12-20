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

import AvailabilityExceptionForm from "../components/availability-exception-form";
import { createAvailabilityException } from "../actions/create-availability-exception";
import { getAvailabilityExceptionFormData } from "../data/get-availability-exception-form-data";

type AdminRole =
  | "superadmin"
  | "admin"
  | "appointmentManager"
  | "contentManager";

async function NewAvailabilityExceptionContent() {
  const session = await requireAdminSession();
  const role = session.user.role as AdminRole;

  const canCreateException = await hasAdminPermissionForRole(role, {
    availabilityExceptions: ["create"],
  });

  if (!canCreateException) {
    notFound();
  }

  const formData = await getAvailabilityExceptionFormData();

  if (!formData) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-muted">
      <AdminHeader
        title="Create Availability Exception"
        user={{
          name: session.user.name,
          role: session.user.role ?? "user",
        }}
      />

      <div className="p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-4xl">
          {/* Page heading and navigation */}
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-foreground">
                Create Availability Exception
              </h2>

              <p className="mt-2 text-sm leading-relaxed text-brand-grey">
                Record leave, training, personal time or closures that affect
                healthcare professional availability.
              </p>
            </div>

            <Link
              href="/admin/availability-exceptions"
              className="inline-flex w-fit shrink-0 items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-brand-secondary hover:bg-brand-secondary hover:text-brand-white! focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              <FaArrowLeft size={14} />
              Back to Availability Exceptions
            </Link>
          </div>

          {/* Availability exception form */}
          <div className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6 lg:p-8">
            <AvailabilityExceptionForm
              professionals={formData.professionals}
              locations={formData.locations}
              onSubmit={createAvailabilityException}
            />
          </div>
        </div>
      </div>
    </main>
  );
}

export default function NewAvailabilityExceptionPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <NewAvailabilityExceptionContent />
    </Suspense>
  );
}
