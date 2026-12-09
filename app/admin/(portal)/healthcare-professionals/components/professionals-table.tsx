"use client";

import Image from "next/image";
import Link from "next/link";

type Professional = {
  id: string;
  firstName: string;
  lastName: string;
  jobTitle: string;
  specialty: string | null;
  image: string | null;
  profileStatus: "PENDING" | "APPROVED" | "REJECTED";
  operationalStatus: "ACTIVE" | "INACTIVE";
  showOnWebsite: boolean;
};

interface ProfessionalsTableProps {
  professionals: Professional[];
}

export default function ProfessionalsTable({
  professionals,
}: ProfessionalsTableProps) {
  if (professionals.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-background px-6 py-12 text-center">
        <h3 className="text-lg font-semibold text-foreground">
          No professionals found
        </h3>

        <p className="mt-2 text-sm text-brand-grey">
          Try adjusting your search or filters.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-background">
      <table className="w-full min-w-225 text-left text-sm">
        <thead className="border-b border-border bg-muted">
          <tr>
            <th className="px-5 py-4 font-medium text-foreground">
              Professional
            </th>
            <th className="px-5 py-4 font-medium text-foreground">Job Title</th>
            <th className="px-5 py-4 font-medium text-foreground">Specialty</th>
            <th className="px-5 py-4 font-medium text-foreground">
              Profile Status
            </th>
            <th className="px-5 py-4 font-medium text-foreground">
              Operational Status
            </th>
            <th className="px-5 py-4 font-medium text-foreground">Website</th>
            <th className="px-5 py-4 text-right font-medium text-foreground">
              Actions
            </th>
          </tr>
        </thead>

        <tbody className="divide-y divide-border">
          {professionals.map((professional) => (
            <tr
              key={professional.id}
              className="transition-colors hover:bg-muted/50"
            >
              <td className="px-5 py-4">
                <div className="flex items-center gap-3">
                  {professional.image ? (
                    <Image
                      src={professional.image}
                      alt={`${professional.firstName} ${professional.lastName}`}
                      width={60}
                      height={60}
                      unoptimized
                      className="h-15 w-15 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                      {professional.firstName.charAt(0)}
                      {professional.lastName.charAt(0)}
                    </div>
                  )}
                  
                  <span className="font-medium text-foreground">
                    {professional.firstName} {professional.lastName}
                  </span>
                </div>
              </td>
              
              <td className="px-5 py-4 text-brand-grey">
                {professional.jobTitle}
              </td>
              
              <td className="px-5 py-4 text-brand-grey">
                {professional.specialty || "—"}
              </td>
              
              <td className="px-5 py-4">{professional.profileStatus}</td>
              
              <td className="px-5 py-4">{professional.operationalStatus}</td>
              
              <td className="px-5 py-4">
                {professional.showOnWebsite ? "Published" : "Hidden"}
              </td>
              
              <td className="px-5 py-4 text-right">
                <Link
                  href={`/admin/healthcare-professionals/${professional.id}`}
                  className="font-medium text-primary hover:underline"
                >
                  View
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
