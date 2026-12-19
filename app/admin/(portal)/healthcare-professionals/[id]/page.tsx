import Image from "next/image";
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
import { ProfessionalLocationAssignments } from "../components/professional-location-assignments";

import AdminHeader from "../../components/admin-header";
import AdminLoading from "../../components/admin-loading";
import { getProfessionalById } from "../data/get-professional-by-id";
import { OperationalStatusForm } from "../components/operational-status-form";
import { ProfessionalServiceAssignments } from "../components/professional-service-assignments";
import { FaArrowLeft } from "react-icons/fa";

interface ProfessionalDetailsPageProps {
  params: Promise<{ id: string }>;
}

type AdminRole =
  | "superadmin"
  | "admin"
  | "appointmentManager"
  | "contentManager";

function formatDate(date: Date | string | null) {
  if (!date) return "Not provided";

  return new Date(date).toLocaleDateString("en-GB");
}

function formatLabel(value: string) {
  return value.replace(/_/g, " ");
}

async function ProfessionalDetailsContent({
  params,
}: ProfessionalDetailsPageProps) {
  const { id } = await params;

  const session = await requireAdminSession();
  const professional = await getProfessionalById(id);

  if (!professional) {
    notFound();
  }

  const role = session.user.role as AdminRole;

  const canCreateCredentials = professional.canReadCredentials
    ? await hasAdminPermissionForRole(role, {
        credentials: ["create"],
      })
    : false;

  const canUploadCredentialDocuments = professional.canReadCredentials
    ? await hasAdminPermissionForRole(role, {
        credentials: ["upload"],
      })
    : false;

  const canReviewCredentialDocuments = professional.canReadCredentials
    ? await hasAdminPermissionForRole(role, {
        credentials: ["reviewDocuments"],
      })
    : false;

  const canUpdateCredentials = professional.canReadCredentials
    ? await hasAdminPermissionForRole(role, {
        credentials: ["update"],
      })
    : false;

  const canVerifyCredentials = professional.canReadCredentials
    ? await hasAdminPermissionForRole(role, {
        credentials: ["verify"],
      })
    : false;

  const canReviewProfessionalProfile = await hasAdminPermissionForRole(role, {
    professionals: ["update"],
  });

  const canUpdateOperationalStatus = await hasAdminPermissionForRole(role, {
    professionals: ["update"],
  });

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

          <div className="flex flex-wrap items-center gap-3">
            {canReviewProfessionalProfile && (
              <Link
                href={`/admin/healthcare-professionals/${professional.id}/edit`}
                className="inline-flex w-fit items-center gap-2 rounded-lg border border-primary bg-primary px-4 py-2.5 text-sm font-medium text-brand-white! transition-colors hover:border-brand-secondary hover:bg-brand-secondary! focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                Edit Profile
              </Link>
            )}

            <Link
              href="/admin/healthcare-professionals"
              className="inline-flex w-fit items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-brand-secondary hover:bg-brand-secondary hover:text-brand-white! focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              <FaArrowLeft size={14} />
              Back to Professionals
            </Link>
          </div>
        </div>

        {/* Profile overview */}
        <section className="rounded-xl border border-border bg-background p-6">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
            <div className="h-32 w-32 shrink-0 overflow-hidden rounded-xl border border-border bg-muted">
              {professional.image ? (
                <Image
                  src={professional.image}
                  alt={fullName}
                  width={128}
                  height={128}
                  unoptimized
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

        {/* Operational Status */}
        {canUpdateOperationalStatus && (
          <section className="mt-6 rounded-xl border border-border bg-background p-6">
            <OperationalStatusForm
              professionalId={professional.id}
              operationalStatus={professional.operationalStatus}
              profileStatus={professional.profileStatus}
            />
          </section>
        )}

        {/* Professional Service Assignments */}
        <ProfessionalServiceAssignments
          professionalId={professional.id}
          assignments={professional.services}
          assignableServices={professional.assignableServices}
          canManageServices={professional.canManageServices}
          canReadCredentials={professional.canReadCredentials}
        />
        
        {/* Professional Location Assignments */}
        <ProfessionalLocationAssignments
          professionalId={professional.id}
          assignments={professional.locations}
          assignableLocations={professional.assignableLocations}
          canManageLocations={professional.canManageLocations}
        />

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

            {/* Add a separate credential */}
            {canCreateCredentials && (
              <div className="mb-6 rounded-lg border border-border bg-muted/30 p-4 sm:p-5">
                <h4 className="text-sm font-semibold text-foreground">
                  Add Another Credential
                </h4>

                <p className="mt-1 text-sm text-brand-grey">
                  Record each qualification, professional license, or
                  certification separately. Each credential has its own
                  supporting document and document history.
                </p>

                <div className="mt-4">
                  <CredentialForm
                    professionalId={professional.id}
                    hasExistingCredentials={professional.credentials.length > 0}
                  />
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
                {professional.credentials.map((credential) => {
                  // Documents are returned newest first by the data query.
                  const latestDocument = credential.documents[0] ?? null;

                  // The accepted document remains the active supporting
                  // document until a replacement is accepted.
                  const acceptedDocument =
                    credential.documents.find(
                      (document) => document.reviewStatus === "ACCEPTED",
                    ) ?? null;

                  const primaryDocument = acceptedDocument ?? latestDocument;

                  const latestIsSeparateReplacement =
                    latestDocument !== null &&
                    primaryDocument !== null &&
                    latestDocument.id !== primaryDocument.id;

                  const hasPendingReview = credential.documents.some(
                    (document) => document.reviewStatus === "PENDING_REVIEW",
                  );

                  const historyDocuments = credential.documents.filter(
                    (document) =>
                      document.id !== primaryDocument?.id &&
                      document.id !==
                        (latestIsSeparateReplacement
                          ? latestDocument?.id
                          : null),
                  );

                  return (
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

                      {/* Supporting documents */}
                      <div className="mt-5">
                        <h5 className="text-sm font-semibold text-foreground">
                          Supporting Document
                        </h5>

                        <p className="mt-1 text-xs leading-5 text-brand-grey">
                          Each credential has its own supporting document.
                          Replacing it creates a new version without deleting
                          previous records.
                        </p>

                        {/* Accepted document */}
                        {acceptedDocument && (
                          <div className="mt-4 rounded-lg border border-success/30 bg-success-muted/20 p-4">
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                              <p className="text-xs font-semibold text-foreground">
                                Accepted supporting document
                              </p>

                              <span className="rounded-full bg-success-muted px-3 py-1 text-xs font-medium text-success">
                                Accepted · Version{" "}
                                {acceptedDocument.versionNumber}
                              </span>
                            </div>

                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                              <div className="min-w-0">
                                <p className="break-all text-sm font-medium text-foreground">
                                  {acceptedDocument.fileName}
                                </p>

                                <p className="mt-1 text-xs text-brand-grey">
                                  {acceptedDocument.mimeType} ·{" "}
                                  {Math.round(acceptedDocument.fileSize / 1024)}{" "}
                                  KB
                                </p>

                                <p className="mt-1 text-xs text-brand-grey">
                                  Uploaded by {acceptedDocument.uploadedBy.name}{" "}
                                  · {formatDate(acceptedDocument.createdAt)}
                                </p>
                              </div>

                              <div className="flex shrink-0 flex-wrap gap-2">
                                <a
                                  href={`/api/admin/healthcare-professionals/credentials/${acceptedDocument.id}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                                >
                                  View
                                </a>

                                <a
                                  href={`/api/admin/healthcare-professionals/credentials/${acceptedDocument.id}?download=true`}
                                  className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white! transition-colors hover:opacity-90"
                                >
                                  Download
                                </a>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Latest replacement that is not yet accepted */}
                        {latestIsSeparateReplacement && latestDocument && (
                          <div className="mt-4 rounded-lg border border-border bg-muted/30 p-4">
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                              <p className="text-xs font-semibold text-foreground">
                                Latest replacement upload
                              </p>

                              <span
                                className={`rounded-full px-3 py-1 text-xs font-medium ${
                                  latestDocument.reviewStatus ===
                                  "PENDING_REVIEW"
                                    ? "bg-warning-muted text-warning"
                                    : "bg-danger-muted text-danger"
                                }`}
                              >
                                {formatLabel(latestDocument.reviewStatus)} ·
                                Version {latestDocument.versionNumber}
                              </span>
                            </div>

                            <p className="break-all text-sm font-medium text-foreground">
                              {latestDocument.fileName}
                            </p>

                            <p className="mt-1 text-xs text-brand-grey">
                              Uploaded by {latestDocument.uploadedBy.name} ·{" "}
                              {formatDate(latestDocument.createdAt)}
                            </p>

                            <div className="mt-3 flex flex-wrap gap-2">
                              <a
                                href={`/api/admin/healthcare-professionals/credentials/${latestDocument.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                              >
                                View
                              </a>

                              <a
                                href={`/api/admin/healthcare-professionals/credentials/${latestDocument.id}?download=true`}
                                className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white! transition-colors hover:opacity-90"
                              >
                                Download
                              </a>
                            </div>

                            {latestDocument.reviewStatus === "PENDING_REVIEW" &&
                              canReviewCredentialDocuments && (
                                <div className="mt-4 border-t border-border pt-4">
                                  <CredentialDocumentReviewForm
                                    documentId={latestDocument.id}
                                  />
                                </div>
                              )}

                            {latestDocument.reviewStatus ===
                              "PENDING_REVIEW" && (
                              <p className="mt-3 text-xs leading-5 text-brand-grey">
                                This replacement is awaiting review. The
                                previously accepted document remains valid until
                                this replacement is accepted.
                              </p>
                            )}

                            {latestDocument.reviewStatus === "REJECTED" && (
                              <p className="mt-3 text-xs leading-5 text-brand-grey">
                                This replacement was rejected. The previously
                                accepted document remains valid.
                              </p>
                            )}
                          </div>
                        )}

                        {/* No accepted document yet */}
                        {!acceptedDocument && !latestDocument && (
                          <p className="mt-3 text-sm text-brand-grey">
                            No supporting document has been uploaded for this
                            credential yet.
                          </p>
                        )}

                        {!acceptedDocument &&
                          latestDocument &&
                          !latestIsSeparateReplacement && (
                            <div className="mt-4 rounded-lg border border-border bg-muted/30 p-4">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-xs font-semibold text-foreground">
                                  Latest supporting document
                                </p>

                                <span className="rounded-full bg-info-muted px-3 py-1 text-xs font-medium text-info">
                                  {formatLabel(latestDocument.reviewStatus)} ·
                                  Version {latestDocument.versionNumber}
                                </span>
                              </div>

                              <p className="mt-2 break-all text-sm font-medium text-foreground">
                                {latestDocument.fileName}
                              </p>

                              <p className="mt-1 text-xs text-brand-grey">
                                Uploaded by {latestDocument.uploadedBy.name} ·{" "}
                                {formatDate(latestDocument.createdAt)}
                              </p>

                              <div className="mt-3 flex flex-wrap gap-2">
                                <a
                                  href={`/api/admin/healthcare-professionals/credentials/${latestDocument.id}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                                >
                                  View
                                </a>

                                <a
                                  href={`/api/admin/healthcare-professionals/credentials/${latestDocument.id}?download=true`}
                                  className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white! transition-colors hover:opacity-90"
                                >
                                  Download
                                </a>
                              </div>

                              {latestDocument.reviewStatus ===
                                "PENDING_REVIEW" &&
                                canReviewCredentialDocuments && (
                                  <div className="mt-4 border-t border-border pt-4">
                                    <CredentialDocumentReviewForm
                                      documentId={latestDocument.id}
                                    />
                                  </div>
                                )}
                            </div>
                          )}

                        {/* Upload or replace document */}
                        {canUploadCredentialDocuments && (
                          <div className="mt-4 rounded-lg border border-border bg-muted/30 p-4">
                            {hasPendingReview ? (
                              <p className="text-sm leading-6 text-brand-grey">
                                A document for this credential is already
                                awaiting review. You can upload another
                                replacement after that review is completed.
                              </p>
                            ) : (
                              <CredentialDocumentUploadForm
                                credentialId={credential.id}
                                hasExistingDocument={
                                  credential.documents.length > 0
                                }
                              />
                            )}
                          </div>
                        )}

                        {/* Older document versions */}
                        {historyDocuments.length > 0 && (
                          <details className="mt-4 rounded-lg border border-border">
                            <summary className="cursor-pointer px-4 py-3 text-sm font-medium text-foreground">
                              Document History ({historyDocuments.length}{" "}
                              {historyDocuments.length === 1
                                ? "previous version"
                                : "previous versions"}
                              )
                            </summary>

                            <div className="space-y-3 border-t border-border p-4">
                              {historyDocuments.map((document) => (
                                <div
                                  key={document.id}
                                  className="rounded-lg border border-border p-4"
                                >
                                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                    <div className="min-w-0">
                                      <p className="break-all text-sm font-medium text-foreground">
                                        {document.fileName}
                                      </p>

                                      <p className="mt-1 text-xs text-brand-grey">
                                        Version {document.versionNumber} ·{" "}
                                        {document.mimeType} ·{" "}
                                        {Math.round(document.fileSize / 1024)}{" "}
                                        KB
                                      </p>

                                      <p className="mt-1 text-xs text-brand-grey">
                                        Uploaded by {document.uploadedBy.name} ·{" "}
                                        {formatDate(document.createdAt)}
                                      </p>
                                    </div>

                                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                                      <span className="rounded-full bg-info-muted px-3 py-1 text-xs font-medium text-info">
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

                                  {canReviewCredentialDocuments &&
                                    document.reviewStatus ===
                                      "PENDING_REVIEW" && (
                                      <div className="mt-4 border-t border-border pt-4">
                                        <CredentialDocumentReviewForm
                                          documentId={document.id}
                                        />
                                      </div>
                                    )}

                                  {document.reviewedBy && (
                                    <div className="mt-3 border-t border-border pt-3">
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

                                  {document.reviews.length > 0 && (
                                    <details className="mt-3 border-t border-border pt-3">
                                      <summary className="cursor-pointer text-xs font-semibold text-foreground">
                                        Review History (
                                        {document.reviews.length})
                                      </summary>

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
                                                Reviewed by{" "}
                                                {review.reviewer.name}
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
                                    </details>
                                  )}
                                </div>
                              ))}
                            </div>
                          </details>
                        )}
                      </div>

                      {/* Credential verification */}
                      {canVerifyCredentials && (
                        <div className="mt-5 rounded-lg border border-border bg-muted/30 p-4">
                          <CredentialVerificationForm
                            credentialId={credential.id}
                          />
                        </div>
                      )}
                      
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
                                    <p className="mt-1 break-all text-sm text-foreground">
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
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}

export default function HealthcareProfessionalDetailsPage({
  params,
}: ProfessionalDetailsPageProps) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <ProfessionalDetailsContent params={params} />
    </Suspense>
  );
}
