import { Suspense } from "react";
import { notFound } from "next/navigation";

import { requireAdminSession, hasAdminPermission } from "@/lib/auth/session";

import AdminHeader from "../components/admin-header";
import AdminLoading from "../components/admin-loading";

import { getLocations } from "./data/get-locations";
import LocationsList from "./components/locations-list";

async function LocationsContent() {
  const session = await requireAdminSession();

  const [
    locations,
    canCreateLocations,
    canEditLocations,
    canManageLocationStatus,
  ] = await Promise.all([
    getLocations(),
    hasAdminPermission({
      locations: ["create"],
    }),
    hasAdminPermission({
      locations: ["update"],
    }),
    hasAdminPermission({
      locations: ["deactivate"],
    }),
  ]);

  if (!locations) {
    notFound();
  }
  
  return (
    <main className="min-h-screen bg-muted">
      <AdminHeader
        title="Healthcare Locations"
        user={{
          name: session.user.name,
          role: session.user.role ?? "user",
        }}
      />
      
      <div className="space-y-8 p-6 lg:p-8">
        <div>
          <h2 className="text-2xl font-semibold text-foreground">
            Healthcare Locations
          </h2>
          
          <p className="mt-2 text-sm text-brand-grey">
            Manage the healthcare facilities and locations where the initiative
            provides services.
          </p>
        </div>
        
        <LocationsList
          locations={locations}
          canCreateLocations={canCreateLocations}
          canEditLocations={canEditLocations}
          canManageLocationStatus={canManageLocationStatus}
        />
      </div>
    </main>
  );
}

export default function LocationsPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <LocationsContent />
    </Suspense>
  );
}
