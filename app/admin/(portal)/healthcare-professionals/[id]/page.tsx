import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";

import { hasAdminPermission, requireAdminSession } from "@/lib/auth/session";

import AdminHeader from "../../components/admin-header";
import AdminLoading from "../../components/admin-loading";
import { getProfessionalById } from "../data/get-professional-by-id";

interface ProfessionalDetailsPageProps {
  params: Promise<{ id: string }>;
}

async function ProfessionalDetailsContent({ id }: { id: string }) {
  const session = await requireAdminSession();

  const canRead = await hasAdminPermission({
    professionals: ["read"],
  });

  if (!canRead) {
    notFound();
  }

  const professional = await getProfessionalById(id);

  if (!professional) {
    notFound();
  }

  const fullName = `${professional.firstName} ${professional.lastName}`;

  return (
    <main className="min-h-screen bg-muted">
      <AdminHeader
        title="Healthcare Professional Details"
        user={{
          name: session.user.name,
          role: session.user.role ?? "user",
        }}
      />

      <div className="p-6 lg:p-8">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-foreground">
              {fullName}
            </h2>

            <p className="mt-2 text-sm text-brand-grey">
              View and manage this healthcare professional&apos;s profile.
            </p>
          </div>

          <Link
            href="/admin/healthcare-professionals"
            className="inline-flex w-fit items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <span aria-hidden="true">←</span>
            Back to Professionals
          </Link>
        </div>

        {/* Profile overview */}
        <section className="rounded-xl border border-border bg-background p-6">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
            <div className="h-32 w-32 shrink-0 overflow-hidden rounded-xl border border-border bg-muted">
              {professional.image ? (
                <img
                  src={professional.image}
                  alt={fullName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-brand-grey">
                  No image
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="text-xl font-semibold text-foreground">
                {fullName}
              </h3>

              <p className="mt-1 text-sm text-brand-grey">
                {professional.jobTitle}
              </p>

              {professional.specialty && (
                <p className="mt-1 text-sm text-brand-grey">
                  {professional.specialty}
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-full bg-info-muted px-3 py-1 text-xs font-medium text-info">
                  {professional.profileStatus}
                </span>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    professional.operationalStatus === "ACTIVE"
                      ? "bg-success-muted text-success"
                      : "bg-muted text-brand-grey"
                  }`}
                >
                  {professional.operationalStatus}
                </span>

                <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-foreground">
                  {professional.showOnWebsite
                    ? "Visible on website"
                    : "Hidden from website"}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 border-t border-border pt-6 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-brand-grey">
                Email Address
              </p>
              <p className="mt-2 text-sm text-foreground">
                {professional.email || "Not provided"}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-brand-grey">
                Phone Number
              </p>
              <p className="mt-2 text-sm text-foreground">
                {professional.phone || "Not provided"}
              </p>
            </div>
          </div>

          <div className="mt-6 border-t border-border pt-6">
            <p className="text-xs font-medium text-brand-grey">Biography</p>

            <p className="mt-2 whitespace-pre-line text-sm leading-7 text-foreground">
              {professional.bio || "No biography provided."}
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

export default function HealthcareProfessionalDetailsPage({
  params,
}: ProfessionalDetailsPageProps) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <ProfessionalDetailsPageContent params={params} />
    </Suspense>
  );
}

async function ProfessionalDetailsPageContent({
  params,
}: ProfessionalDetailsPageProps) {
  const { id } = await params;

  return <ProfessionalDetailsContent id={id} />;
}
