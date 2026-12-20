import { Suspense } from "react";
import { FiCalendar, FiClock, FiCheckCircle, FiXCircle } from "react-icons/fi";

import { requireAdminSession, hasAdminPermission } from "@/lib/auth/session";

import AdminHeader from "../components/admin-header";
import AdminLoading from "../components/admin-loading";
import StatCard from "./components/stat-card";
import AppointmentActivityChart from "./components/appointment-activity-chart";
import RequestsByServiceChart from "./components/requests-by-service-chart";
import RecentAppointmentsTable from "./components/recent-appointments-table";
import RecentEnquiries from "./components/recent-enquiries";

const dashboardStats = [
  {
    title: "Total Requests",
    value: 128,
    description: "All appointment requests",
    icon: FiCalendar,
  },
  {
    title: "Pending Review",
    value: 24,
    description: "Requests awaiting review",
    icon: FiClock,
  },
  {
    title: "Confirmed",
    value: 89,
    description: "Successfully confirmed requests",
    icon: FiCheckCircle,
  },
  {
    title: "Cancelled",
    value: 15,
    description: "Cancelled appointment requests",
    icon: FiXCircle,
  },
];

async function AdminDashboardContent() {
  const session = await requireAdminSession();
  
  const [canReadAppointments, canReadEnquiries] = await Promise.all([
    hasAdminPermission({
      appointments: ["read"],
    }),
    hasAdminPermission({
      enquiries: ["read"],
    }),
  ]);
  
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
            Here&apos;s an overview of your healthcare administration
            activities.
          </p>
        </section>
        
        {canReadAppointments && (
          <>
            <section>
              <div className="mb-5">
                <h3 className="text-lg font-semibold text-foreground">
                  Appointment Overview
                </h3>
                
                <p className="mt-1 text-sm text-brand-grey">
                  A summary of appointment request activity.
                </p>
              </div>
              
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                {dashboardStats.map((stat) => (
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
            
            <section className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-2">
              <AppointmentActivityChart />
              <RequestsByServiceChart />
            </section>
            
            <section className="mt-8">
              <RecentAppointmentsTable />
            </section>
          </>
        )}
        
        {canReadEnquiries && (
          <section className="mt-8">
            <RecentEnquiries />
          </section>
        )}
        
        {!canReadAppointments && !canReadEnquiries && (
          <section className="rounded-xl border border-border bg-background p-6">
            <h3 className="text-lg font-semibold text-foreground">
              Welcome to your dashboard
            </h3>
            
            <p className="mt-2 text-sm text-brand-grey">
              Your dashboard overview will display information relevant to your
              assigned responsibilities.
            </p>
          </section>
        )}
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
