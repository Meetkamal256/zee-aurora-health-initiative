"use client";

type HealthcareService = {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  image: string | null;
  defaultDurationMinutes: number | null;
  pricingType:
    | "FIXED_PRICE"
    | "STARTING_PRICE"
    | "PRICE_ON_REQUEST"
    | "NO_PRICE_DISPLAY";
  priceAmount: string | null;
  currency: string;
  eligibilityStatus: "PENDING_REVIEW" | "APPROVED";
  isActive: boolean;
  acceptsAppointments: boolean;
  sortOrder: number;
  category: {
    id: string;
    name: string;
    isActive: boolean;
  };
  _count: {
    professionals: number;
  };
};

interface HealthcareServicesTableProps {
  services: HealthcareService[];
}

function getPricingLabel(service: HealthcareService) {
  switch (service.pricingType) {
    case "FIXED_PRICE":
      return service.priceAmount
        ? `${service.currency} ${Number(service.priceAmount).toLocaleString()}`
        : "Price not set";
    
    case "STARTING_PRICE":
      return service.priceAmount
        ? `From ${service.currency} ${Number(service.priceAmount).toLocaleString()}`
        : "Starting price not set";
    
    case "PRICE_ON_REQUEST":
      return "Price on request";

    case "NO_PRICE_DISPLAY":
      return "Not displayed";

    default:
      return "Not set";
  }
}

export default function HealthcareServicesTable({
  services,
}: HealthcareServicesTableProps) {
  if (services.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-background px-6 py-12 text-center">
        <h3 className="text-lg font-semibold text-foreground">
          No services found
        </h3>

        <p className="mt-2 text-sm text-brand-grey">
          Try adjusting your search or filters.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-background">
      <table className="w-full min-w-300 text-left text-sm">
        <thead className="border-b border-border bg-muted">
          <tr>
            <th className="px-5 py-4 font-medium text-foreground">Service</th>

            <th className="px-5 py-4 font-medium text-foreground">Category</th>

            <th className="px-5 py-4 font-medium text-foreground">Duration</th>

            <th className="px-5 py-4 font-medium text-foreground">Pricing</th>

            <th className="px-5 py-4 font-medium text-foreground">
              Eligibility
            </th>

            <th className="px-5 py-4 font-medium text-foreground">
              Appointments
            </th>

            <th className="px-5 py-4 font-medium text-foreground">Status</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-border">
          {services.map((service) => (
            <tr
              key={service.id}
              className="transition-colors hover:bg-muted/50"
            >
              <td className="px-5 py-4">
                <div>
                  <p className="font-medium text-foreground">{service.name}</p>

                  {service.shortDescription && (
                    <p className="mt-1 max-w-sm truncate text-xs text-brand-grey">
                      {service.shortDescription}
                    </p>
                  )}
                </div>
              </td>

              <td className="px-5 py-4 text-brand-grey">
                {service.category.name}
              </td>

              <td className="px-5 py-4 text-brand-grey">
                {service.defaultDurationMinutes
                  ? `${service.defaultDurationMinutes} mins`
                  : "Not set"}
              </td>

              <td className="px-5 py-4 text-brand-grey">
                {getPricingLabel(service)}
              </td>

              <td className="px-5 py-4">
                <span
                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                    service.eligibilityStatus === "APPROVED"
                      ? "bg-green-100 text-green-700"
                      : "bg-amber-100 text-amber-700"
                  }`}
                >
                  {service.eligibilityStatus === "APPROVED"
                    ? "Approved"
                    : "Pending review"}
                </span>
              </td>

              <td className="px-5 py-4">
                <span
                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                    service.acceptsAppointments
                      ? "bg-green-100 text-green-700"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {service.acceptsAppointments ? "Enabled" : "Disabled"}
                </span>
              </td>

              <td className="px-5 py-4">
                <span
                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                    service.isActive
                      ? "bg-green-100 text-green-700"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {service.isActive ? "Active" : "Inactive"}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
