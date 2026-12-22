import { Suspense } from "react";
import { notFound } from "next/navigation";

import { FiCalendar, FiClock, FiCheckCircle, FiXCircle } from "react-icons/fi";

import StatCard from "../dashboard/components/stat-card";

import { requireAdminSession, hasAdminPermission } from "@/lib/auth/session";

import { getAppointments } from "./data/get-appointments";

import AdminHeader from "../components/admin-header";
import AdminLoading from "../components/admin-loading";
import AppointmentsList from "./components/appointments-list";

type SearchParams = Promise<{
  page?: string;
  pageSize?: string;
  search?: string;
  status?: string;
  serviceId?: string;
  date?: string;
}>;

const APPOINTMENT_STATUSES = [
  "ALL",
  "REQUESTED",
  "UNDER_REVIEW",
  "PROPOSAL_SENT",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
  "DECLINED",
  "NO_SHOW",
  "VOIDED",
] as const;

type AppointmentStatusFilter = (typeof APPOINTMENT_STATUSES)[number];

const PAGE_SIZES = [10, 20, 50] as const;

function getSingleParam(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

function getValidPage(value?: string) {
  const page = Number(value);

  return Number.isInteger(page) && page > 0 ? page : 1;
}

function getValidPageSize(value?: string) {
  const pageSize = Number(value);

  return PAGE_SIZES.includes(pageSize as (typeof PAGE_SIZES)[number])
    ? pageSize
    : 10;
}

function getValidStatus(value?: string): AppointmentStatusFilter {
  return APPOINTMENT_STATUSES.includes(value as AppointmentStatusFilter)
    ? (value as AppointmentStatusFilter)
    : "ALL";
}

async function AppointmentsContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const session = await requireAdminSession();

  const canReadAppointments = await hasAdminPermission({
    appointments: ["read"],
  });

  if (!canReadAppointments) {
    notFound();
  }

  const params = await searchParams;

  const page = getValidPage(getSingleParam(params.page));
  const pageSize = getValidPageSize(getSingleParam(params.pageSize));
  const search = getSingleParam(params.search) ?? "";
  const status = getValidStatus(getSingleParam(params.status));
  const serviceId = getSingleParam(params.serviceId) ?? "";
  const date = getSingleParam(params.date) ?? "";

  const appointmentData = await getAppointments({
    page,
    pageSize,
    search,
    status,
    serviceId,
    date,
  });

  if (!appointmentData) {
    notFound();
  }

  const { overviewCounts } = appointmentData;

  const appointmentStats = [
    {
      title: "All Appointments",
      value: overviewCounts.ALL,
      description: "Total appointment requests",
      icon: FiCalendar,
    },
    {
      title: "Pending Review",
      value: overviewCounts.PENDING_REVIEW,
      description: "Awaiting administrative review",
      icon: FiClock,
    },
    {
      title: "Confirmed",
      value: overviewCounts.CONFIRMED,
      description: "Successfully scheduled appointments",
      icon: FiCheckCircle,
    },
    {
      title: "Cancelled",
      value: overviewCounts.CANCELLED,
      description: "Cancelled appointment requests",
      icon: FiXCircle,
    },
  ];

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

        <section className="mt-6">
          <AppointmentsList
            appointments={appointmentData.appointments}
            services={appointmentData.services}
            totalItems={appointmentData.totalItems}
            totalPages={appointmentData.totalPages}
            currentPage={appointmentData.currentPage}
            pageSize={appointmentData.pageSize}
            statusCounts={appointmentData.statusCounts}
            filters={appointmentData.filters}
          />
        </section>
      </div>
    </main>
  );
}

export default async function AppointmentsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AppointmentsContent searchParams={searchParams} />
    </Suspense>
  );
}
