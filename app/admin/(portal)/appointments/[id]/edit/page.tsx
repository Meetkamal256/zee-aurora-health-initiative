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
    import { getAppointmentEditData } from "../../data/get-appointment-edit-data";
    import AppointmentEditForm from "../../components/appointment-edit-form";

    interface AppointmentEditPageProps {
    params: Promise<{ id: string }>;
    }

    type AdminRole =
    | "superadmin"
    | "admin"
    | "appointmentManager"
    | "contentManager";

    async function AppointmentEditContent({ params }: AppointmentEditPageProps) {
    const { id } = await params;
    
    const session = await requireAdminSession();
    const role = session.user.role as AdminRole;
    
    const canUpdateAppointments = await hasAdminPermissionForRole(role, {
        appointments: ["update"],
    });
    
    if (!canUpdateAppointments) {
        notFound();
    }
    
    const data = await getAppointmentEditData(id);
    
    if (!data) {
        notFound();
    }
    
    return (
        <main className="min-h-screen bg-muted">
        <AdminHeader
            title="Edit Appointment"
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
                    Edit Appointment {data.appointment.reference}
                </h2>
                
                <p className="mt-2 text-sm text-brand-grey">
                    Update the patient information and appointment request details.
                </p>
                </div>

                <Link
                href={`/admin/appointments/${id}`}
                className="inline-flex w-fit shrink-0 items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-brand-secondary hover:bg-brand-secondary hover:text-brand-white! focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                <FaArrowLeft size={14} />
                Back to Appointment
                </Link>
            </div>

            <AppointmentEditForm
                appointment={data.appointment}
                services={data.services}
                locations={data.locations}
            />
            </div>
        </div>
        </main>
    );
    }

    export default function AppointmentEditPage({
    params,
    }: AppointmentEditPageProps) {
    return (
        <Suspense fallback={<AdminLoading />}>
        <AppointmentEditContent params={params} />
        </Suspense>
    );
    }
