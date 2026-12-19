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
import { getLocationById } from "../data/get-location-by-id";
import LocationDetails from "../components/location-details";

interface LocationDetailsPageProps {
  params: Promise<{ id: string }>;
}

type AdminRole =
  | "superadmin"
  | "admin"
  | "appointmentManager"
  | "contentManager";

async function LocationDetailsContent({ params }: LocationDetailsPageProps) {
  const { id } = await params;

  const session = await requireAdminSession();
  const role = session.user.role as AdminRole;

  const canReadLocations = await hasAdminPermissionForRole(role, {
    locations: ["read"],
  });

  if (!canReadLocations) {
    notFound();
  }

  const [location, canEditLocation] = await Promise.all([
    getLocationById(id),
    hasAdminPermissionForRole(role, {
      locations: ["update"],
    }),
  ]);

  if (!location) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-muted">
      <AdminHeader
        title="Healthcare Location Details"
        user={{
          name: session.user.name,
          role: session.user.role ?? "user",
        }}
      />

      <div className="p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-4xl">
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-foreground">
                {location.name}
              </h2>

              <p className="mt-2 text-sm text-brand-grey">
                View and manage this healthcare location&apos;s information.
              </p>
            </div>

            <Link
              href="/admin/locations"
              className="inline-flex w-fit shrink-0 items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-brand-secondary hover:bg-brand-secondary hover:text-brand-white! focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              <FaArrowLeft size={14} />
              Back to Healthcare Locations
            </Link>
          </div>

          <LocationDetails
            location={location}
            canEditLocation={canEditLocation}
          />
        </div>
      </div>
    </main>
  );
}

export default function LocationDetailsPage({
  params,
}: LocationDetailsPageProps) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <LocationDetailsContent params={params} />
    </Suspense>
  );
}
