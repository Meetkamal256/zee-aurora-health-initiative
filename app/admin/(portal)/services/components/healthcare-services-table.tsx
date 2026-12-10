"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { reviewHealthcareService } from "../actions/review-healthcare-service";
import { updateHealthcareServiceStatus } from "../actions/update-healthcare-service-status";
import { updateHealthcareServiceAppointmentAcceptance } from "../actions/update-healthcare-service-appointment-acceptance";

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
  eligibilityStatus: "PENDING_REVIEW" | "APPROVED" | "REJECTED";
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
  canReviewServices: boolean;
  canEditServices: boolean;
  canManageServiceStatus: boolean;
  canManageAppointmentAcceptance: boolean;
}

type Feedback = {
  type: "success" | "error";
  message: string;
};

type ReviewAction = "APPROVE" | "REJECT";
type ServiceStatusAction = "ACTIVATE" | "DEACTIVATE";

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

function getEligibilityLabel(status: HealthcareService["eligibilityStatus"]) {
  switch (status) {
    case "APPROVED":
      return "Approved";
    case "REJECTED":
      return "Rejected";
    case "PENDING_REVIEW":
      return "Pending review";
  }
}

function getEligibilityStyles(status: HealthcareService["eligibilityStatus"]) {
  switch (status) {
    case "APPROVED":
      return "bg-green-100 text-green-700";
    case "REJECTED":
      return "bg-red-100 text-red-700";
    case "PENDING_REVIEW":
      return "bg-amber-100 text-amber-700";
  }
}

export default function HealthcareServicesTable({
  services,
  canReviewServices,
  canEditServices,
  canManageServiceStatus,
  canManageAppointmentAcceptance,
}: HealthcareServicesTableProps) {
  const router = useRouter();

  // Eligibility review state.
  const [selectedService, setSelectedService] =
    useState<HealthcareService | null>(null);
  const [reviewAction, setReviewAction] = useState<ReviewAction | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  // Operational status state.
  const [selectedStatusService, setSelectedStatusService] =
    useState<HealthcareService | null>(null);
  const [statusAction, setStatusAction] = useState<ServiceStatusAction | null>(
    null,
  );
  const [statusReason, setStatusReason] = useState("");

  // Appointment acceptance state.
  const [selectedAcceptanceService, setSelectedAcceptanceService] =
    useState<HealthcareService | null>(null);
  const [acceptanceTarget, setAcceptanceTarget] = useState<boolean | null>(
    null,
  );
  const [isUpdatingAcceptance, setIsUpdatingAcceptance] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  // Eligibility review handlers.
  function openReviewModal(service: HealthcareService, action: ReviewAction) {
    setSelectedService(service);
    setReviewAction(action);
    setRejectionReason("");
    setFeedback(null);
  }

  function closeReviewModal() {
    if (isSubmitting) return;

    setSelectedService(null);
    setReviewAction(null);
    setRejectionReason("");
  }

  async function handleReview() {
    if (!selectedService || !reviewAction) return;

    const reason = rejectionReason.trim();

    if (reviewAction === "REJECT" && !reason) {
      setFeedback({
        type: "error",
        message: "Please provide a reason for rejecting this service.",
      });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const result =
        reviewAction === "APPROVE"
          ? await reviewHealthcareService(selectedService.id, "APPROVE")
          : await reviewHealthcareService(selectedService.id, "REJECT", reason);

      if (!result.success) {
        setFeedback({
          type: "error",
          message: result.message,
        });
        return;
      }

      setSelectedService(null);
      setReviewAction(null);
      setRejectionReason("");

      setFeedback({
        type: "success",
        message: result.message,
      });

      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message:
          reviewAction === "APPROVE"
            ? "Unable to approve this service. Please try again."
            : "Unable to reject this service. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  // Operational status handlers.
  function openStatusModal(
    service: HealthcareService,
    action: ServiceStatusAction,
  ) {
    setSelectedStatusService(service);
    setStatusAction(action);
    setStatusReason("");
    setFeedback(null);
  }

  function closeStatusModal() {
    if (isSubmitting) return;

    setSelectedStatusService(null);
    setStatusAction(null);
    setStatusReason("");
  }

  async function handleStatusUpdate() {
    if (!selectedStatusService || !statusAction) return;

    const reason = statusReason.trim();

    if (statusAction === "DEACTIVATE" && !reason) {
      setFeedback({
        type: "error",
        message: "Please provide a reason for deactivating this service.",
      });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const result = await updateHealthcareServiceStatus(
        selectedStatusService.id,
        statusAction,
        reason || undefined,
      );

      if (!result.success) {
        setFeedback({
          type: "error",
          message: result.message,
        });
        return;
      }

      setSelectedStatusService(null);
      setStatusAction(null);
      setStatusReason("");

      setFeedback({
        type: "success",
        message: result.message,
      });

      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message:
          statusAction === "ACTIVATE"
            ? "Unable to activate this service. Please try again."
            : "Unable to deactivate this service. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  // Appointment acceptance handlers.
  function openAcceptanceModal(
    service: HealthcareService,
    acceptsAppointments: boolean,
  ) {
    setSelectedAcceptanceService(service);
    setAcceptanceTarget(acceptsAppointments);
    setFeedback(null);
  }

  function closeAcceptanceModal() {
    if (isUpdatingAcceptance) return;

    setSelectedAcceptanceService(null);
    setAcceptanceTarget(null);
  }

  async function handleAcceptanceUpdate() {
    if (!selectedAcceptanceService || acceptanceTarget === null) return;

    setIsUpdatingAcceptance(true);
    setFeedback(null);

    try {
      const result = await updateHealthcareServiceAppointmentAcceptance(
        selectedAcceptanceService.id,
        acceptanceTarget,
      );

      if (!result.success) {
        setFeedback({
          type: "error",
          message: result.message,
        });
        return;
      }

      setSelectedAcceptanceService(null);
      setAcceptanceTarget(null);

      setFeedback({
        type: "success",
        message: result.message,
      });

      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "Unable to update appointment acceptance. Please try again.",
      });
    } finally {
      setIsUpdatingAcceptance(false);
    }
  }

  const canActivate = (service: HealthcareService) =>
    service.eligibilityStatus === "APPROVED" && service.category.isActive;

  if (services.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-background px-6 py-12 text-center">
        <h3 className="text-lg font-semibold text-foreground">
          No services found
        </h3>

        <p className="mt-2 text-sm text-muted-foreground">
          Try adjusting your search or filters.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-4">
        {/* Feedback Toast */}
        {feedback && (
          <div
            role={feedback.type === "error" ? "alert" : "status"}
            aria-live="polite"
            className={`fixed right-4 top-4 z-60 flex w-[calc(100%-2rem)] max-w-md items-start gap-3 rounded-xl border p-4 shadow-lg ${
              feedback.type === "success"
                ? "border-green-200 bg-background"
                : "border-red-200 bg-background"
            }`}
          >
            <span
              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                feedback.type === "success"
                  ? "bg-green-100 text-green-700"
                  : "bg-red-100 text-red-700"
              }`}
            >
              {feedback.type === "success" ? "✓" : "!"}
            </span>

            <p className="flex-1 text-sm text-foreground">{feedback.message}</p>

            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Dismiss notification"
              className="rounded-md px-2 py-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              ✕
            </button>
          </div>
        )}

        {/* Healthcare Services Table */}
        <div className="overflow-x-auto rounded-xl border border-border bg-background">
          <table className="w-full min-w-275 text-left text-sm">
            <thead className="border-b border-border bg-muted">
              <tr>
                <th className="px-5 py-4 font-medium text-foreground">
                  Service
                </th>

                <th className="px-5 py-4 font-medium text-foreground">
                  Category
                </th>

                <th className="px-5 py-4 font-medium text-foreground">
                  Duration
                </th>

                <th className="px-5 py-4 font-medium text-foreground">
                  Pricing
                </th>

                <th className="px-5 py-4 font-medium text-foreground">
                  Eligibility
                </th>

                <th className="px-5 py-4 font-medium text-foreground">
                  Appointments
                </th>

                <th className="px-5 py-4 font-medium text-foreground">
                  Status
                </th>

                {(canReviewServices ||
                  canEditServices ||
                  canManageServiceStatus ||
                  canManageAppointmentAcceptance) && (
                  <th className="px-5 py-4 font-medium text-foreground">
                    Actions
                  </th>
                )}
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
                      <p className="font-medium text-foreground">
                        {service.name}
                      </p>

                      {service.shortDescription && (
                        <p className="mt-1 max-w-sm truncate text-xs text-muted-foreground">
                          {service.shortDescription}
                        </p>
                      )}
                    </div>
                  </td>

                  <td className="px-5 py-4 text-muted-foreground">
                    {service.category.name}
                  </td>

                  <td className="px-5 py-4 text-muted-foreground">
                    {service.defaultDurationMinutes
                      ? `${service.defaultDurationMinutes} mins`
                      : "Not set"}
                  </td>

                  <td className="px-5 py-4 text-muted-foreground">
                    {getPricingLabel(service)}
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${getEligibilityStyles(
                        service.eligibilityStatus,
                      )}`}
                    >
                      {getEligibilityLabel(service.eligibilityStatus)}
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

                  {/* Service Actions */}
                  {(canReviewServices ||
                    canEditServices ||
                    canManageServiceStatus ||
                    canManageAppointmentAcceptance) && (
                    <td className="px-5 py-4">
                      <div className="flex flex-nowrap items-center gap-2 whitespace-nowrap">
                        {canEditServices && (
                          <button
                            type="button"
                            onClick={() =>
                              router.push(`/admin/services/${service.id}/edit`)
                            }
                            className="rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground transition-colors hover:border-primary hover:bg-muted"
                          >
                            Edit
                          </button>
                        )}

                        {canReviewServices &&
                          service.eligibilityStatus !== "APPROVED" && (
                            <button
                              type="button"
                              onClick={() =>
                                openReviewModal(service, "APPROVE")
                              }
                              disabled={isSubmitting}
                              className="rounded-lg bg-primary px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              Approve
                            </button>
                          )}

                        {canReviewServices &&
                          service.eligibilityStatus !== "REJECTED" && (
                            <button
                              type="button"
                              onClick={() => openReviewModal(service, "REJECT")}
                              disabled={isSubmitting}
                              className="rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              Reject
                            </button>
                          )}

                        {canManageServiceStatus &&
                          (service.isActive ? (
                            <button
                              type="button"
                              onClick={() =>
                                openStatusModal(service, "DEACTIVATE")
                              }
                              disabled={isSubmitting}
                              className="rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              Deactivate
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                openStatusModal(service, "ACTIVATE")
                              }
                              disabled={isSubmitting || !canActivate(service)}
                              title={
                                !canActivate(service)
                                  ? service.eligibilityStatus !== "APPROVED"
                                    ? "This service must be approved before activation."
                                    : "The service category must be active before this service can be activated."
                                  : "Reactivate this healthcare service"
                              }
                              className="rounded-lg bg-primary px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              Activate
                            </button>
                          ))}

                        {canManageAppointmentAcceptance && (
                          <button
                            type="button"
                            onClick={() =>
                              openAcceptanceModal(
                                service,
                                !service.acceptsAppointments,
                              )
                            }
                            disabled={
                              isUpdatingAcceptance ||
                              (!service.acceptsAppointments &&
                                (!service.isActive ||
                                  service.eligibilityStatus !== "APPROVED" ||
                                  !service.category.isActive))
                            }
                            title={
                              service.acceptsAppointments
                                ? "Disable appointment acceptance"
                                : !service.isActive
                                  ? "Activate this service before enabling appointment acceptance."
                                  : service.eligibilityStatus !== "APPROVED"
                                    ? "This service must be approved before accepting appointments."
                                    : !service.category.isActive
                                      ? "Activate the service category before enabling appointment acceptance."
                                      : "Enable appointment acceptance"
                            }
                            className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                              service.acceptsAppointments
                                ? "border border-red-200 text-red-600 hover:bg-red-50"
                                : "bg-primary text-white hover:bg-secondary"
                            }`}
                          >
                            {service.acceptsAppointments
                              ? "Disable Acceptance"
                              : "Enable Acceptance"}
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Eligibility Review Confirmation Modal */}
      {selectedService && reviewAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeReviewModal();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="review-service-title"
            className="w-full max-w-lg rounded-xl border border-border bg-background p-6 shadow-xl"
          >
            <div className="flex items-start gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg font-semibold ${
                  reviewAction === "APPROVE"
                    ? "bg-green-100 text-green-700"
                    : "bg-red-100 text-red-700"
                }`}
              >
                {reviewAction === "APPROVE" ? "✓" : "!"}
              </div>

              <div>
                <h2
                  id="review-service-title"
                  className="text-lg font-semibold text-foreground"
                >
                  {reviewAction === "APPROVE"
                    ? "Approve Healthcare Service"
                    : "Reject Healthcare Service"}
                </h2>

                <p className="mt-1 text-sm text-muted-foreground">
                  {selectedService.name}
                </p>
              </div>
            </div>

            {reviewAction === "APPROVE" ? (
              <div className="mt-5 space-y-3">
                <p className="text-sm leading-6 text-muted-foreground">
                  Are you sure you want to approve this healthcare service? This
                  confirms that it has passed the eligibility review.
                </p>

                <div className="rounded-lg border border-border bg-muted/50 p-4">
                  <p className="text-sm font-medium text-foreground">
                    Please note
                  </p>

                  <p className="mt-1 text-sm leading-5 text-muted-foreground">
                    Approval does not automatically activate the service or
                    enable appointment bookings. These remain separate
                    administrative decisions.
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-5">
                <p className="text-sm leading-6 text-muted-foreground">
                  Please provide a reason for rejecting this healthcare service.
                  This reason will be recorded for administrative reference.
                </p>

                <div className="mt-4">
                  <label
                    htmlFor="rejection-reason"
                    className="mb-2 block text-sm font-medium text-foreground"
                  >
                    Rejection reason
                  </label>

                  <textarea
                    id="rejection-reason"
                    value={rejectionReason}
                    onChange={(event) => setRejectionReason(event.target.value)}
                    maxLength={2000}
                    rows={5}
                    placeholder="Explain why this healthcare service is being rejected..."
                    disabled={isSubmitting}
                    className="w-full resize-y rounded-lg border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary disabled:opacity-50"
                  />

                  <p className="mt-1 text-right text-xs text-muted-foreground">
                    {rejectionReason.length}/2000 characters
                  </p>
                </div>
              </div>
            )}

            {feedback?.type === "error" && (
              <p role="alert" className="mt-3 text-sm text-red-600">
                {feedback.message}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={closeReviewModal}
                disabled={isSubmitting}
                className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleReview}
                disabled={
                  isSubmitting ||
                  (reviewAction === "REJECT" && !rejectionReason.trim())
                }
                className={`rounded-lg px-4 py-2.5 text-sm font-medium text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                  reviewAction === "APPROVE"
                    ? "bg-primary hover:bg-secondary"
                    : "bg-red-600 hover:bg-red-700"
                }`}
              >
                {isSubmitting
                  ? reviewAction === "APPROVE"
                    ? "Approving..."
                    : "Rejecting..."
                  : reviewAction === "APPROVE"
                    ? "Confirm Approval"
                    : "Confirm Rejection"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Service Activation / Deactivation Modal */}
      {selectedStatusService && statusAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeStatusModal();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="service-status-title"
            className="w-full max-w-lg rounded-xl border border-border bg-background p-6 shadow-xl"
          >
            <div className="flex items-start gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg font-semibold ${
                  statusAction === "ACTIVATE"
                    ? "bg-green-100 text-green-700"
                    : "bg-red-100 text-red-700"
                }`}
              >
                {statusAction === "ACTIVATE" ? "✓" : "!"}
              </div>

              <div>
                <h2
                  id="service-status-title"
                  className="text-lg font-semibold text-foreground"
                >
                  {statusAction === "ACTIVATE"
                    ? "Activate Healthcare Service"
                    : "Deactivate Healthcare Service"}
                </h2>

                <p className="mt-1 text-sm text-muted-foreground">
                  {selectedStatusService.name}
                </p>
              </div>
            </div>

            {statusAction === "DEACTIVATE" ? (
              <div className="mt-5 space-y-4">
                <p className="text-sm leading-6 text-muted-foreground">
                  Are you sure you want to deactivate this healthcare service?
                  It will no longer be operational or accept new appointments.
                </p>

                <div className="rounded-lg border border-border bg-muted/50 p-4">
                  <p className="text-sm font-medium text-foreground">
                    What happens next?
                  </p>

                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-5 text-muted-foreground">
                    <li>Appointment acceptance will be disabled.</li>
                    <li>
                      Existing appointments and records will be preserved.
                    </li>
                    <li>Professional assignments will be preserved.</li>
                    <li>The service can be reactivated later.</li>
                  </ul>
                </div>

                <div>
                  <label
                    htmlFor="status-reason"
                    className="mb-2 block text-sm font-medium text-foreground"
                  >
                    Reason for deactivation
                    <span className="ml-1 text-red-600">*</span>
                  </label>

                  <textarea
                    id="status-reason"
                    value={statusReason}
                    onChange={(event) => setStatusReason(event.target.value)}
                    maxLength={2000}
                    rows={4}
                    placeholder="Explain why this healthcare service is being deactivated..."
                    disabled={isSubmitting}
                    className="w-full resize-y rounded-lg border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary disabled:opacity-50"
                  />

                  <p className="mt-1 text-right text-xs text-muted-foreground">
                    {statusReason.length}/2000 characters
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                <p className="text-sm leading-6 text-muted-foreground">
                  Are you sure you want to activate this healthcare service?
                  This will make the service active and operational.
                </p>

                <div className="rounded-lg border border-border bg-muted/50 p-4">
                  <p className="text-sm font-medium text-foreground">
                    Please note
                  </p>

                  <p className="mt-1 text-sm leading-5 text-muted-foreground">
                    The service will become operational, whether it is being
                    activated for the first time or reactivated. Appointment
                    acceptance will remain disabled until an administrator
                    enables it separately.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="status-reason"
                    className="mb-2 block text-sm font-medium text-foreground"
                  >
                    Reason for reactivation
                    <span className="ml-1 text-muted-foreground">
                      (Optional)
                    </span>
                  </label>

                  <textarea
                    id="status-reason"
                    value={statusReason}
                    onChange={(event) => setStatusReason(event.target.value)}
                    maxLength={2000}
                    rows={3}
                    placeholder="You may provide a reason for reactivating this service..."
                    disabled={isSubmitting}
                    className="w-full resize-y rounded-lg border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary disabled:opacity-50"
                  />

                  <p className="mt-1 text-right text-xs text-muted-foreground">
                    {statusReason.length}/2000 characters
                  </p>
                </div>
              </div>
            )}

            {feedback?.type === "error" && (
              <p role="alert" className="mt-3 text-sm text-red-600">
                {feedback.message}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={closeStatusModal}
                disabled={isSubmitting}
                className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleStatusUpdate}
                disabled={
                  isSubmitting ||
                  (statusAction === "DEACTIVATE" && !statusReason.trim())
                }
                className={`rounded-lg px-4 py-2.5 text-sm font-medium text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                  statusAction === "ACTIVATE"
                    ? "bg-primary hover:bg-secondary"
                    : "bg-red-600 hover:bg-red-700"
                }`}
              >
                {isSubmitting
                  ? statusAction === "ACTIVATE"
                    ? "Activating..."
                    : "Deactivating..."
                  : statusAction === "ACTIVATE"
                    ? "Activate Service"
                    : "Confirm Deactivation"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Appointment Acceptance Confirmation Modal */}
      {selectedAcceptanceService && acceptanceTarget !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeAcceptanceModal();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="appointment-acceptance-title"
            className="w-full max-w-lg rounded-xl border border-border bg-background p-6 shadow-xl"
          >
            <div className="flex items-start gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg font-semibold ${
                  acceptanceTarget
                    ? "bg-green-100 text-green-700"
                    : "bg-red-100 text-red-700"
                }`}
              >
                {acceptanceTarget ? "✓" : "!"}
              </div>

              <div>
                <h2
                  id="appointment-acceptance-title"
                  className="text-lg font-semibold text-foreground"
                >
                  {acceptanceTarget
                    ? "Enable Appointment Acceptance"
                    : "Disable Appointment Acceptance"}
                </h2>

                <p className="mt-1 text-sm text-muted-foreground">
                  {selectedAcceptanceService.name}
                </p>
              </div>
            </div>

            {acceptanceTarget ? (
              <div className="mt-5 space-y-4">
                <p className="text-sm leading-6 text-muted-foreground">
                  Are you sure you want to enable appointment acceptance for
                  this healthcare service?
                </p>

                <div className="rounded-lg border border-border bg-muted/50 p-4">
                  <p className="text-sm font-medium text-foreground">
                    Please note
                  </p>

                  <p className="mt-1 text-sm leading-5 text-muted-foreground">
                    When enabled, patients can submit appointment requests for
                    this service. Our team will review each request and, where
                    appropriate, send an appointment proposal for the patient to
                    accept or decline. Submitting a request does not
                    automatically confirm an appointment.
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                <p className="text-sm leading-6 text-muted-foreground">
                  Are you sure you want to disable appointment acceptance for
                  this healthcare service?
                </p>

                <div className="rounded-lg border border-border bg-muted/50 p-4">
                  <p className="text-sm font-medium text-foreground">
                    Please note
                  </p>

                  <p className="mt-1 text-sm leading-5 text-muted-foreground">
                    The service will no longer be marked as accepting new
                    appointment requests. Existing appointment records will
                    remain unchanged.
                  </p>
                </div>
              </div>
            )}

            {feedback?.type === "error" && (
              <p role="alert" className="mt-3 text-sm text-red-600">
                {feedback.message}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={closeAcceptanceModal}
                disabled={isUpdatingAcceptance}
                className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleAcceptanceUpdate}
                disabled={isUpdatingAcceptance}
                className={`rounded-lg px-4 py-2.5 text-sm font-medium text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                  acceptanceTarget
                    ? "bg-primary hover:bg-secondary"
                    : "bg-red-600 hover:bg-red-700"
                }`}
              >
                {isUpdatingAcceptance
                  ? "Updating..."
                  : acceptanceTarget
                    ? "Enable Acceptance"
                    : "Disable Acceptance"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
