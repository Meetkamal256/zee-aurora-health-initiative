import Link from "next/link";
import {
  FiMapPin,
  FiPhone,
  FiMail,
  FiCalendar,
  FiUsers,
  FiClipboard,
  FiBookOpen,
} from "react-icons/fi";

type LocationDetailsData = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  type: "CLINIC" | "HOSPITAL" | "HEALTHCARE_CENTRE" | "OTHER";
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  country: string;
  postalCode: string | null;
  latitude: { toString(): string } | null;
  longitude: { toString(): string } | null;
  phone: string | null;
  email: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  _count: {
    professionals: number;
    appointments: number;
    trainingSessions: number;
    availabilityExceptions: number;
    appointmentProposals: number;
  };
};

interface LocationDetailsProps {
  location: LocationDetailsData;
  canEditLocation: boolean;
}

const locationTypeLabels: Record<LocationDetailsData["type"], string> = {
  CLINIC: "Clinic",
  HOSPITAL: "Hospital",
  HEALTHCARE_CENTRE: "Healthcare Centre",
  OTHER: "Other",
};

function formatDate(date: Date) {
  return new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function DetailItem({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  return (
    <div>
      <p className="text-xs font-medium text-brand-grey">{label}</p>
      <p className="mt-2 wrap-break-word text-sm text-foreground">
        {value || "Not provided"}
      </p>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-primary/10 p-2 text-primary">
          <Icon size={18} />
        </div>
        
        <div>
          <p className="text-xs text-brand-grey">{label}</p>
          <p className="mt-1 text-xl font-semibold text-foreground">{value}</p>
        </div>
      </div>
    </div>
  );
}

export default function LocationDetails({
  location,
  canEditLocation,
}: LocationDetailsProps) {
  const fullAddress = [
    location.addressLine1,
    location.addressLine2,
    location.city,
    location.state,
    location.country,
    location.postalCode,
  ]
    .filter(Boolean)
    .join(", ");
  
  return (
    <div className="space-y-6">
      {/* Location overview */}
      <section className="rounded-xl border border-border bg-background p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-medium text-brand-grey">
              Healthcare Location
            </p>
            
            <h3 className="mt-2 text-xl font-semibold text-foreground">
              {location.name}
            </h3>
            
            <p className="mt-1 text-sm text-brand-grey">
              {locationTypeLabels[location.type]}
            </p>
            
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  location.isActive
                    ? "bg-success-muted text-success"
                    : "bg-muted text-brand-grey"
                }`}
              >
                {location.isActive ? "Active" : "Inactive"}
              </span>
              
              <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-foreground">
                {location.slug}
              </span>
            </div>
          </div>
          
          {canEditLocation && (
            <Link
              href={`/admin/locations/${location.id}/edit`}
              className="inline-flex w-fit shrink-0 items-center rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-brand-white! transition-colors hover:bg-brand-secondary"
            >
              Edit Location
            </Link>
          )}
        </div>
        
        <div className="mt-6 border-t border-border pt-6">
          <DetailItem
            label="Description"
            value={location.description || "No description provided."}
          />
        </div>
      </section>
      
      {/* Location statistics */}
      <section>
        <h3 className="mb-4 text-lg font-semibold text-foreground">
          Location Overview
        </h3>
        
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            icon={FiUsers}
            label="Assigned Professionals"
            value={location._count.professionals}
          />
          
          <StatCard
            icon={FiClipboard}
            label="Appointments"
            value={location._count.appointments}
          />
          
          <StatCard
            icon={FiBookOpen}
            label="Training Sessions"
            value={location._count.trainingSessions}
          />
          
          <StatCard
            icon={FiCalendar}
            label="Availability Exceptions"
            value={location._count.availabilityExceptions}
          />
          
          <StatCard
            icon={FiClipboard}
            label="Appointment Proposals"
            value={location._count.appointmentProposals}
          />
        </div>
      </section>
      
      {/* Address information */}
      <section className="rounded-xl border border-border bg-background p-6">
        <div className="mb-5 flex items-center gap-3">
          <FiMapPin className="text-primary" size={20} />
          
          <h3 className="text-lg font-semibold text-foreground">
            Address Information
          </h3>
        </div>
        
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <DetailItem label="Address Line 1" value={location.addressLine1} />
          
          <DetailItem label="Address Line 2" value={location.addressLine2} />
          
          <DetailItem label="City" value={location.city} />
          
          <DetailItem label="State" value={location.state} />
          
          <DetailItem label="Country" value={location.country} />
          
          <DetailItem label="Postal Code" value={location.postalCode} />
        </div>
        
        {(location.latitude !== null || location.longitude !== null) && (
          <div className="mt-6 grid grid-cols-1 gap-6 border-t border-border pt-6 sm:grid-cols-2">
            <DetailItem
              label="Latitude"
              value={location.latitude?.toString()}
            />
            
            <DetailItem
              label="Longitude"
              value={location.longitude?.toString()}
            />
          </div>
        )}
        
        <div className="mt-6 border-t border-border pt-6">
          <DetailItem label="Full Address" value={fullAddress} />
        </div>
      </section>
      
      {/* Contact information */}
      <section className="rounded-xl border border-border bg-background p-6">
        <h3 className="mb-5 text-lg font-semibold text-foreground">
          Contact Information
        </h3>
        
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <div className="mb-2 flex items-center gap-2 text-brand-grey">
              <FiPhone size={15} />
              <p className="text-xs font-medium">Phone Number</p>
            </div>
            
            <p className="text-sm text-foreground">
              {location.phone || "Not provided"}
            </p>
          </div>
          
          <div>
            <div className="mb-2 flex items-center gap-2 text-brand-grey">
              <FiMail size={15} />
              <p className="text-xs font-medium">Email Address</p>
            </div>
            
            <p className="wrap-break-word text-sm text-foreground">
              {location.email || "Not provided"}
            </p>
          </div>
        </div>
      </section>
      
      {/* Record information */}
      <section className="rounded-xl border border-border bg-background p-6">
        <h3 className="mb-5 text-lg font-semibold text-foreground">
          Record Information
        </h3>
        
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <DetailItem
            label="Date Created"
            value={formatDate(location.createdAt)}
          />
          
          <DetailItem
            label="Last Updated"
            value={formatDate(location.updatedAt)}
          />
        </div>
      </section>
    </div>
  );
}
