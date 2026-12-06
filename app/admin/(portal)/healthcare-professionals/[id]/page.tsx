import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";

import {
  hasAdminPermissionForRole,
  requireAdminSession,
} from "@/lib/auth/session";

import CredentialForm from "../components/credential-form";
import { CredentialDocumentUploadForm } from "../components/credential-document-upload-form";
import { CredentialDocumentReviewForm } from "../components/credential-document-review-form";
import { CredentialEditSection } from "../components/credential-edit-section";
import { CredentialVerificationForm } from "../components/credential-verification-form";
import { ProfileReviewForm } from "../components/profile-review-form";

import AdminHeader from "../../components/admin-header";
import AdminLoading from "../../components/admin-loading";
import { getProfessionalById } from "../data/get-professional-by-id";

interface ProfessionalDetailsPageProps {
  params: Promise<{ id: string }>;
}

type AdminRole =
  | "superadmin"
  | "admin"
  | "appointmentManager"
  | "contentManager";

// Format dates for display.
function formatDate(date: Date | string | null) {
  if (!date) return "Not provided";

  return new Date(date).toLocaleDateString("en-GB");
}

// Make enum values easier to read.
function formatLabel(value: string) {
  return value.replace(/_/g, " ");
}

// Main page content.
async function ProfessionalDetailsContent({
  params,
}: ProfessionalDetailsPageProps) {
  // Get the professional ID from the URL.
  const { id } = await params;

  // Authenticate the administrator.
  const session = await requireAdminSession();

  // Retrieve the professional and related records.
  // The data-access function independently checks permissions.
  const professional = await getProfessionalById(id);

  if (!professional) {
    notFound();
  }

  // Check separately whether the administrator can create credentials.
  const canCreateCredentials = professional.canReadCredentials
    ? await hasAdminPermissionForRole(session.user.role as AdminRole, {
        credentials: ["create"],
      })
    : false;

  // Check whether the administrator can upload credential documents.
  const canUploadCredentialDocuments = professional.canReadCredentials
    ? await hasAdminPermissionForRole(session.user.role as AdminRole, {
        credentials: ["upload"],
      })
    : false;

  // Check whether the administrator can review credential documents.
  const canReviewCredentialDocuments = professional.canReadCredentials
    ? await hasAdminPermissionForRole(session.user.role as AdminRole, {
        credentials: ["reviewDocuments"],
      })
    : false;

  // Check whether the administrator can edit credentials.
  const canUpdateCredentials = professional.canReadCredentials
    ? await hasAdminPermissionForRole(session.user.role as AdminRole, {
        credentials: ["update"],
      })
    : false;

  // Check whether the administrator can verify credentials.
  const canVerifyCredentials = professional.canReadCredentials
    ? await hasAdminPermissionForRole(session.user.role as AdminRole, {
        credentials: ["verify"],
      })
    : false;

  // Check whether the administrator can review professional profiles.
  const canReviewProfessionalProfile = await hasAdminPermissionForRole(
    session.user.role as AdminRole,
    {
      professionals: ["update"],
    },
  );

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

          {/* Contact information */}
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

          {/* Biography */}
          <div className="mt-6 border-t border-border pt-6">
            <p className="text-xs font-medium text-brand-grey">Biography</p>

            <p className="mt-2 whitespace-pre-line text-sm leading-7 text-foreground">
              {professional.bio || "No biography provided."}
            </p>
          </div>
        </section>

        {/* Professional Credentials */}
        {professional.canReadCredentials && (
          <section className="mt-6 rounded-xl border border-border bg-background p-6">
            <div className="mb-5">
              <h3 className="text-lg font-semibold text-foreground">
                Professional Credentials
              </h3>
              <p className="mt-1 text-sm text-brand-grey">
                Qualifications and professional registration records.
              </p>
            </div>

            {/* Credential creation form */}
            {canCreateCredentials && (
              <div className="mb-6 rounded-lg border border-border bg-muted/30 p-4 sm:p-5">
                <h4 className="text-sm font-semibold text-foreground">
                  Add a Credential
                </h4>

                <p className="mt-1 text-sm text-brand-grey">
                  Record a professional qualification or registration.
                </p>

                <div className="mt-4">
                  <CredentialForm professionalId={professional.id} />
                </div>
              </div>
            )}

            {professional.credentials.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border px-4 py-8 text-center">
                <p className="text-sm font-medium text-foreground">
                  No credentials added
                </p>
                <p className="mt-1 text-sm text-brand-grey">
                  No professional credentials have been recorded for this
                  individual.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {professional.credentials.map((credential) => (
                  <div
                    key={credential.id}
                    className="rounded-lg border border-border p-4 sm:p-5"
                  >
                    {/* Credential information */}
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <h4 className="font-medium text-foreground">
                          {credential.credentialName}
                        </h4>

                        <p className="mt-1 text-sm text-brand-grey">
                          {formatLabel(credential.credentialType)}
                        </p>
                      </div>

                      <span className="w-fit rounded-full bg-info-muted px-3 py-1 text-xs font-medium text-info">
                        {formatLabel(credential.verificationStatus)}
                      </span>
                    </div>

                    {/* Credential details */}
                    <div className="mt-4 grid grid-cols-1 gap-4 border-b border-border pb-5 sm:grid-cols-2 lg:grid-cols-3">
                      <div>
                        <p className="text-xs font-medium text-brand-grey">
                          Issuing Body
                        </p>
                        <p className="mt-1 text-sm text-foreground">
                          {credential.issuingBody}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-medium text-brand-grey">
                          Registration Number
                        </p>
                        <p className="mt-1 text-sm text-foreground">
                          {credential.registrationNumber || "Not provided"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-medium text-brand-grey">
                          Issue Date
                        </p>
                        <p className="mt-1 text-sm text-foreground">
                          {formatDate(credential.issueDate)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-medium text-brand-grey">
                          Expiry Date
                        </p>
                        <p className="mt-1 text-sm text-foreground">
                          {formatDate(credential.expiryDate)}
                        </p>
                      </div>
                    </div>
                    <CredentialEditSection
                      professionalId={professional.id}
                      credential={credential}
                      canEdit={canUpdateCredentials}
                    />
                    {/* Credential verification */}
                    {canVerifyCredentials && (
                      <div className="mt-5 rounded-lg border border-border bg-muted/30 p-4">
                        <CredentialVerificationForm
                          credentialId={credential.id}
                        />
                      </div>
                    )}

                    {/* Supporting Documents */}
                    <div className="mt-5">
                      <h5 className="text-sm font-semibold text-foreground">
                        Supporting Documents
                      </h5>

                      {canUploadCredentialDocuments && (
                        <div className="mt-4 rounded-lg border border-border bg-muted/30 p-4">
                          <CredentialDocumentUploadForm
                            credentialId={credential.id}
                          />
                        </div>
                      )}

                      {credential.documents.length === 0 ? (
                        <p className="mt-3 text-sm text-brand-grey">
                          No supporting documents have been uploaded.
                        </p>
                      ) : (
                        <div className="mt-3 space-y-4">
                          {credential.documents.map((document) => (
                            <div
                              key={document.id}
                              className="rounded-lg border border-border p-4"
                            >
                              {/* Document information and actions */}
                              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                <div className="min-w-0">
                                  <p className="wrap-break-word text-sm font-medium text-foreground">
                                    {document.fileName}
                                  </p>

                                  <p className="mt-1 text-xs text-brand-grey">
                                    {document.mimeType} ·{" "}
                                    {Math.round(document.fileSize / 1024)} KB
                                  </p>

                                  <p className="mt-1 text-xs text-brand-grey">
                                    Uploaded by {document.uploadedBy.name} ·{" "}
                                    {formatDate(document.createdAt)}
                                  </p>
                                </div>

                                <div className="flex shrink-0 flex-wrap items-center gap-2">
                                  <span className="w-fit rounded-full bg-info-muted px-3 py-1 text-xs font-medium text-info">
                                    {formatLabel(document.reviewStatus)}
                                  </span>

                                  <a
                                    href={`/api/admin/healthcare-professionals/credentials/${document.id}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                                  >
                                    View
                                  </a>

                                  <a
                                    href={`/api/admin/healthcare-professionals/credentials/${document.id}?download=true`}
                                    className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white! transition-colors hover:opacity-90"
                                  >
                                    Download
                                  </a>
                                </div>
                              </div>

                              {/* Document review controls */}
                              {canReviewCredentialDocuments &&
                                document.reviewStatus !== "SUPERSEDED" && (
                                  <div className="mt-4 border-t border-border pt-4">
                                    <CredentialDocumentReviewForm
                                      documentId={document.id}
                                    />
                                  </div>
                                )}

                              {/* Latest review information */}
                              {document.reviewedBy && (
                                <div className="mt-4 border-t border-border pt-3">
                                  <p className="text-xs text-brand-grey">
                                    Reviewed by {document.reviewedBy.name}
                                    {document.reviewedAt &&
                                      ` · ${formatDate(document.reviewedAt)}`}
                                  </p>

                                  {document.reviewNotes && (
                                    <p className="mt-2 text-sm text-foreground">
                                      {document.reviewNotes}
                                    </p>
                                  )}
                                </div>
                              )}

                              {/* Document review history */}
                              <div className="mt-4 border-t border-border pt-3">
                                <p className="text-xs font-semibold text-foreground">
                                  Review History
                                </p>

                                {document.reviews.length === 0 ? (
                                  <p className="mt-2 text-xs text-brand-grey">
                                    No review history available.
                                  </p>
                                ) : (
                                  <div className="mt-3 space-y-3">
                                    {document.reviews.map((review) => (
                                      <div
                                        key={review.id}
                                        className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between"
                                      >
                                        <div>
                                          <p className="text-sm font-medium text-foreground">
                                            {formatLabel(review.status)}
                                          </p>

                                          <p className="text-xs text-brand-grey">
                                            Reviewed by {review.reviewer.name}
                                          </p>

                                          {review.notes && (
                                            <p className="mt-1 text-sm text-brand-grey">
                                              {review.notes}
                                            </p>
                                          )}
                                        </div>

                                        <span className="text-xs text-brand-grey">
                                          {formatDate(review.createdAt)}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Credential verification history */}
                    <div className="mt-6 border-t border-border pt-5">
                      <h5 className="text-sm font-semibold text-foreground">
                        Verification History
                      </h5>

                      {credential.verifications.length === 0 ? (
                        <p className="mt-3 text-sm text-brand-grey">
                          No verification records available.
                        </p>
                      ) : (
                        <div className="mt-3 space-y-4">
                          {credential.verifications.map((verification) => (
                            <div
                              key={verification.id}
                              className="rounded-lg border border-border p-4"
                            >
                              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                <div>
                                  <p className="text-sm font-medium text-foreground">
                                    {formatLabel(verification.status)}
                                  </p>

                                  <p className="mt-1 text-xs text-brand-grey">
                                    {formatLabel(
                                      verification.verificationMethod,
                                    )}
                                  </p>
                                </div>

                                <span className="text-xs text-brand-grey">
                                  {formatDate(verification.createdAt)}
                                </span>
                              </div>

                              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div>
                                  <p className="text-xs font-medium text-brand-grey">
                                    Reviewed By
                                  </p>
                                  <p className="mt-1 text-sm text-foreground">
                                    {verification.reviewedBy.name}
                                  </p>
                                </div>

                                <div>
                                  <p className="text-xs font-medium text-brand-grey">
                                    Verification Reference
                                  </p>
                                  <p className="mt-1 wrap-break-word text-sm text-foreground">
                                    {verification.verificationReference ||
                                      "Not provided"}
                                  </p>
                                </div>
                              </div>

                              {verification.notes && (
                                <div className="mt-3 border-t border-border pt-3">
                                  <p className="text-xs font-medium text-brand-grey">
                                    Notes
                                  </p>
                                  <p className="mt-1 whitespace-pre-line text-sm text-foreground">
                                    {verification.notes}
                                  </p>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
        
        {/* Profile Review */}
        {canReviewProfessionalProfile && (
          <section className="mt-6 rounded-xl border border-border bg-background p-6">
            <div className="mb-5">
              <h3 className="text-lg font-semibold text-foreground">
                Profile Review
              </h3>
              
              <p className="mt-1 text-sm text-brand-grey">
                Review and approve or reject this healthcare professional&apos;s
                profile.
              </p>
            </div>

            <ProfileReviewForm professionalId={professional.id} />
          </section>
        )}
      </div>
    </main>
  );
}

// Page entry point.
export default function HealthcareProfessionalDetailsPage({
  params,
}: ProfessionalDetailsPageProps) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <ProfessionalDetailsContent params={params} />
    </Suspense>
  );
}
