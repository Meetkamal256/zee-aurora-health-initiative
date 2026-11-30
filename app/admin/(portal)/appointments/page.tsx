import { Suspense } from "react";

import { FiCalendar, FiClock, FiCheckCircle, FiXCircle } from "react-icons/fi";

import StatCard from "../dashboard/components/stat-card";

import { requireAdminSession } from "@/lib/auth/session";
import AdminHeader from "../components/admin-header";
import AdminLoading from "../components/admin-loading";
import AppointmentStatusTabs from "./components/appointment-status-tabs";
import AppointmentFilters from "./components/appointment-filters";
import AppointmentsTable from "./components/appointments-table";
import { sampleAppointments } from "./components/data/data";

const appointmentStats = [
  {
    title: "All Appointments",
    value: 128,
    description: "Total appointment requests",
    icon: FiCalendar,
  },
  {
    title: "Pending Review",
    value: 24,
    description: "Awaiting administrative review",
    icon: FiClock,
  },
  {
    title: "Confirmed",
    value: 89,
    description: "Successfully scheduled appointments",
    icon: FiCheckCircle,
  },
  {
    title: "Cancelled",
    value: 15,
    description: "Cancelled appointment requests",
    icon: FiXCircle,
  },
];

async function AppointmentsContent() {
  const session = await requireAdminSession();

  return (
    <main className="min-h-screen bg-muted">
      <AdminHeader
        title="Appointments"
        user={{
          name: session.user.name,
          role: session.user.role ?? "user",
        }}
      />

      <div className="p-6 lg:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-foreground">
              Appointments
            </h2>

            <p className="mt-2 text-sm text-brand-grey">
              Manage appointment requests, review details and update status.
            </p>
          </div>

          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-medium text-brand-white transition-colors hover:bg-primary/90"
          >
            + New Appointment
          </button>
        </div>

        <section className="mt-8">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {appointmentStats.map((stat) => (
              <StatCard
                key={stat.title}
                title={stat.title}
                value={stat.value}
                description={stat.description}
                icon={stat.icon}
              />
            ))}
          </div>
        </section>

        <section className="mt-8">
          <AppointmentStatusTabs />
        </section>

        <section className="mt-6">
          <AppointmentFilters />
        </section>
        <section className="mt-6">
          <AppointmentsTable appointments={sampleAppointments} />
        </section>
      </div>
    </main>
  );
}

export default function AppointmentsPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AppointmentsContent />
    </Suspense>
  );
}
