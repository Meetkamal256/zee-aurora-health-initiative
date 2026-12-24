"use server";

import { createHash, randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/db/prisma";
import { getAdminSession, hasAdminPermission } from "@/lib/auth/session";
import { getAppUrl } from "@/lib/config/app-url";
import { encryptNotificationPayload } from "@/lib/notifications/secure-payload";

import { evaluateAppointmentAvailability } from "../lib/evaluate-appointment-availability";
import { calculateReservedEndAt } from "../lib/appointment-availability-utils";

const RESERVATION_HOLD_MINUTES = 60;
const DEFAULT_RESPONSE_WINDOW_HOURS = 48;

type CreateAppointmentProposalResult = {
  success: boolean;
  message: string;
  proposalId?: string;
  appointmentId?: string;
};

type ProposalTransactionResult =
  | { kind: "not-found" }
  | { kind: "not-under-review" }
  | { kind: "not-assigned" }
  | { kind: "invalid-time" }
  | { kind: "invalid-service-duration" }
  | { kind: "missing-contact-email" }
  | { kind: "outstanding-proposal" }
  | { kind: "existing-reservation" }
  | { kind: "unavailable"; message: string }
  | { kind: "success"; proposalId: string; appointmentId: string };

function cleanString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Escapes dynamic values before inserting them into an HTML email.
 */
function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    
    return entities[character];
  });
}

/**
 * Formats appointment dates using the organisation's Lagos timezone.
 */
function formatAppointmentDate(date: Date): string {
  return new Intl.DateTimeFormat("en-NG", {
    timeZone: "Africa/Lagos",
    dateStyle: "full",
    timeStyle: "short",
  }).format(date);
}

/**
 * Creates an appointment proposal, temporary reservation and secure
 * patient response token.
 *
 * All database changes and notification creation happen in one transaction.
 */
export async function createAppointmentProposal(
  appointmentIdInput: string,
  startAtInput: string,
): Promise<CreateAppointmentProposalResult> {
  // 1. Authenticate the administrator.
  const session = await getAdminSession();
  
  if (!session) {
    return {
      success: false,
      message: "You must be logged in to create an appointment proposal.",
    };
  }
  
  // 2. Check appointment update permission.
  const canUpdate = await hasAdminPermission({
    appointments: ["update"],
  });
  
  if (!canUpdate) {
    return {
      success: false,
      message: "You are not authorised to create appointment proposals.",
    };
  }

  // 3. Validate the submitted values.
  const appointmentId = cleanString(appointmentIdInput);
  const startAtValue = cleanString(startAtInput);
  
  if (!appointmentId || !startAtValue) {
    return {
      success: false,
      message: "Select a valid appointment date and time.",
    };
  }
  
  const startAt = new Date(startAtValue);
  
  if (Number.isNaN(startAt.getTime())) {
    return {
      success: false,
      message: "The proposed appointment date and time are invalid.",
    };
  }
  
  const now = new Date();
  
  if (startAt <= now) {
    return {
      success: false,
      message: "The proposed appointment must be in the future.",
    };
  }
  
  try {
    // 4. Prepare the secure patient response token.
    // Only its SHA-256 hash will be stored in the response-token table.
    const responseToken = randomBytes(32).toString("base64url");
    
    const tokenHash = createHash("sha256").update(responseToken).digest("hex");
    
    const appUrl = getAppUrl();
    
    const result = await prisma.$transaction(
      async (tx): Promise<ProposalTransactionResult> => {
        // 5. Load the appointment and its current service,
        // assigned professional and optional location.
        const appointment = await tx.appointment.findUnique({
          where: { id: appointmentId },
          select: {
            id: true,
            reference: true,
            status: true,
            serviceId: true,
            professionalId: true,
            locationId: true,
            mode: true,
            patientName: true,
            patientEmail: true,
            contactName: true,
            contactEmail: true,
            
            service: {
              select: {
                id: true,
                name: true,
                defaultDurationMinutes: true,
                bufferMinutes: true,
                pricingType: true,
                priceAmount: true,
                currency: true,
                preAppointmentInstructions: true,
              },
            },
            
            professional: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
              },
            },
            
            location: {
              select: {
                id: true,
                name: true,
                addressLine1: true,
                addressLine2: true,
                city: true,
                state: true,
                country: true,
                postalCode: true,
              },
            },
          },
        });

        if (!appointment) {
          return { kind: "not-found" };
        }

        // Proposals can only be created for appointments under review.
        if (appointment.status !== "UNDER_REVIEW") {
          return { kind: "not-under-review" };
        }

        if (!appointment.professionalId || !appointment.professional) {
          return { kind: "not-assigned" };
        }

        if (!appointment.mode) {
          return { kind: "not-under-review" };
        }

        // The proposal email requires a usable contact email address.
        const recipientEmail =
          cleanString(appointment.contactEmail) ||
          cleanString(appointment.patientEmail);

        if (!recipientEmail) {
          return { kind: "missing-contact-email" };
        }

        const recipientName =
          cleanString(appointment.contactName) ||
          cleanString(appointment.patientName);

        // Use the current approved service duration and buffer.
        const durationMinutes = appointment.service.defaultDurationMinutes;

        if (
          !durationMinutes ||
          !Number.isInteger(durationMinutes) ||
          durationMinutes <= 0 ||
          !Number.isInteger(appointment.service.bufferMinutes) ||
          appointment.service.bufferMinutes < 0
        ) {
          return { kind: "invalid-service-duration" };
        }

        const endAt = new Date(startAt.getTime() + durationMinutes * 60_000);

        const reservedEndAt = calculateReservedEndAt(
          endAt,
          appointment.service.bufferMinutes,
        );

        // 6. Prevent a second outstanding proposal for this appointment.
        const outstandingProposal = await tx.appointmentProposal.findFirst({
          where: {
            appointmentId,
            status: {
              in: ["DRAFT", "AWAITING_RESPONSE"],
            },
          },
          select: { id: true },
        });

        if (outstandingProposal) {
          return { kind: "outstanding-proposal" };
        }

        // 7. Expire elapsed temporary holds for this professional.
        // An elapsed expiresAt value alone does not change reservation status.
        await tx.appointmentReservation.updateMany({
          where: {
            professionalId: appointment.professionalId,
            status: "HELD",
            expiresAt: {
              lte: now,
            },
          },
          data: {
            status: "EXPIRED",
            expiresAt: null,
          },
        });

        // Do not silently replace an existing active reservation
        // belonging to this appointment.
        const existingReservation = await tx.appointmentReservation.findFirst({
          where: {
            appointmentId,
            status: {
              in: ["HELD", "CONFIRMED"],
            },
          },
          select: { id: true },
        });

        if (existingReservation) {
          return { kind: "existing-reservation" };
        }

        // 8. Validate the proposed time against current availability.
        // The evaluator uses this transaction client for its database reads.
        const availability = await evaluateAppointmentAvailability(
          {
            appointmentId,
            professionalId: appointment.professionalId,
            serviceId: appointment.serviceId,
            locationId: appointment.locationId,
            mode: appointment.mode,
            startAt,
            endAt,
          },
          tx,
        );

        if (!availability.available) {
          return {
            kind: "unavailable",
            message: availability.message,
          };
        }

        // 9. Calculate the temporary hold and patient response expiries.
        const reservationExpiresAt = new Date(
          now.getTime() + RESERVATION_HOLD_MINUTES * 60_000,
        );

        const responseExpiresAt = new Date(
          now.getTime() + DEFAULT_RESPONSE_WINDOW_HOURS * 60 * 60_000,
        );

        const professionalName = [
          appointment.professional.firstName,
          appointment.professional.lastName,
        ]
          .filter(Boolean)
          .join(" ");

        const locationAddress = appointment.location
          ? [
              appointment.location.addressLine1,
              appointment.location.addressLine2,
              appointment.location.city,
              appointment.location.state,
              appointment.location.country,
              appointment.location.postalCode,
            ]
              .filter(Boolean)
              .join(", ")
          : null;

        // 10. Update the appointment status conditionally.
        // If another administrator has changed it, no proposal is created.
        const appointmentUpdate = await tx.appointment.updateMany({
          where: {
            id: appointmentId,
            status: "UNDER_REVIEW",
            professionalId: appointment.professionalId,
          },
          data: {
            status: "PROPOSAL_SENT",
            serviceNameSnapshot: appointment.service.name,
            serviceDurationMinutesSnapshot: durationMinutes,
            servicePriceAmountSnapshot: appointment.service.priceAmount,
            serviceCurrencySnapshot: appointment.service.currency,
            serviceInstructionsSnapshot:
              appointment.service.preAppointmentInstructions,
            servicePricingTypeSnapshot: appointment.service.pricingType,
            professionalNameSnapshot: professionalName,
            locationNameSnapshot: appointment.location?.name ?? null,
            locationAddressSnapshot: locationAddress,
            appointmentModeSnapshot: appointment.mode,
          },
        });

        if (appointmentUpdate.count !== 1) {
          return { kind: "not-under-review" };
        }

        // 11. Create the proposal with service, professional and location
        // snapshots so future record edits do not alter this proposal.
        const proposal = await tx.appointmentProposal.create({
          data: {
            appointmentId,
            professionalId: appointment.professionalId,
            locationId: appointment.locationId,
            mode: appointment.mode,
            startAt,
            endAt,
            durationMinutes,
            bufferMinutes: appointment.service.bufferMinutes,

            serviceNameSnapshot: appointment.service.name,
            servicePricingTypeSnapshot: appointment.service.pricingType,
            servicePriceAmountSnapshot: appointment.service.priceAmount,
            serviceCurrencySnapshot: appointment.service.currency,
            serviceInstructionsSnapshot:
              appointment.service.preAppointmentInstructions,

            professionalNameSnapshot: professionalName,
            locationNameSnapshot: appointment.location?.name ?? null,
            locationAddressSnapshot: locationAddress,

            status: "AWAITING_RESPONSE",
            expiresAt: responseExpiresAt,
            createdById: session.user.id,
          },
        });

        // 12. Create the temporary reservation linked to the proposal.
        await tx.appointmentReservation.create({
          data: {
            appointmentId,
            proposalId: proposal.id,
            professionalId: appointment.professionalId,
            startAt,
            endAt,
            reservedStartAt: startAt,
            reservedEndAt,
            status: "HELD",
            expiresAt: reservationExpiresAt,
          },
        });

        // 13. Store the hashed response token.
        await tx.appointmentResponseToken.create({
          data: {
            proposalId: proposal.id,
            tokenHash,
            expiresAt: responseExpiresAt,
          },
        });

        // 14. Build the patient's secure response link.
        const responseUrl = new URL("/appointments/respond", appUrl);

        responseUrl.searchParams.set("token", responseToken);

        // Escape dynamic values before inserting them into HTML.
        const safeRecipientName = escapeHtml(recipientName);
        const safeServiceName = escapeHtml(appointment.service.name);
        const safeProfessionalName = escapeHtml(professionalName);
        const safeAppointmentDate = escapeHtml(formatAppointmentDate(startAt));
        const safeResponseUrl = escapeHtml(responseUrl.toString());

        const safeLocation = appointment.location
          ? `<p><strong>Location:</strong> ${escapeHtml(
              appointment.location.name,
            )}</p>`
          : "";

        const safeInstructions = appointment.service.preAppointmentInstructions
          ? `<p><strong>Instructions:</strong> ${escapeHtml(
              appointment.service.preAppointmentInstructions,
            )}</p>`
          : "";

        const subject = "Your ZAHI appointment proposal";

        const html = `
          <div>
            <h2>Appointment proposal</h2>
            <p>Hello ${safeRecipientName},</p>
            <p>
              ZAHI has proposed the following appointment for you:
            </p>
            <p><strong>Service:</strong> ${safeServiceName}</p>
            <p><strong>Healthcare professional:</strong> ${safeProfessionalName}</p>
            <p><strong>Date and time:</strong> ${safeAppointmentDate} (WAT)</p>
            ${safeLocation}
            ${safeInstructions}
            <p>
              Please respond within 48 hours using the secure link below.
            </p>
            <p>
              <a href="${safeResponseUrl}">Review appointment proposal</a>
            </p>
            <p>
              This proposed time is temporarily held for one hour.
              If the hold expires, you may still accept within the response
              window if the appointment time remains available.
            </p>
            <p>Thank you,<br />ZAHI</p>
          </div>
        `;

        const text = [
          "Appointment proposal",
          "",
          `Hello ${recipientName},`,
          "",
          `Service: ${appointment.service.name}`,
          `Healthcare professional: ${professionalName}`,
          `Date and time: ${formatAppointmentDate(startAt)} (WAT)`,
          ...(appointment.location
            ? [`Location: ${appointment.location.name}`]
            : []),
          "",
          "Please respond within 48 hours using this secure link:",
          responseUrl.toString(),
          "",
          "The proposed time is temporarily held for one hour.",
          "If the hold expires, you may still accept within the response window if the time remains available.",
          "",
          "Thank you,",
          "ZAHI",
        ].join("\n");

        // 15. Encrypt the complete email payload before storing it.
        // This prevents the raw patient response token and URL from
        // being persisted as readable plaintext in the notification outbox.
        const encryptedPayload = encryptNotificationPayload({
          subject,
          html,
          text,
        });

        // Queue the encrypted proposal email for asynchronous delivery.
        await tx.notificationOutbox.create({
          data: {
            type: "APPOINTMENT_PROPOSAL",
            channel: "EMAIL",
            status: "PENDING",
            appointmentId,
            recipientName,
            recipientEmail,
            templateKey: "appointment-proposal",
            payload: encryptedPayload,
            idempotencyKey: `appointment-proposal-${proposal.id}`,
            scheduledAt: now,
          },
        });

        // 16. Record the appointment status transition.
        await tx.appointmentStatusHistory.create({
          data: {
            appointmentId,
            previousStatus: "UNDER_REVIEW",
            newStatus: "PROPOSAL_SENT",
            changedById: session.user.id,
            reason: "Appointment proposal created and queued for delivery.",
          },
        });

        // 17. Record the operation in the audit log.
        await tx.auditLog.create({
          data: {
            actorUserId: session.user.id,
            action: "APPOINTMENT_PROPOSAL_CREATED",
            entityType: "Appointment",
            entityId: appointmentId,
            previousValues: {
              status: "UNDER_REVIEW",
            },
            newValues: {
              status: "PROPOSAL_SENT",
              proposalId: proposal.id,
              professionalId: appointment.professionalId,
              professionalName,
              startAt: startAt.toISOString(),
              endAt: endAt.toISOString(),
              reservationExpiresAt: reservationExpiresAt.toISOString(),
              responseExpiresAt: responseExpiresAt.toISOString(),
            },
          },
        });

        return {
          kind: "success",
          proposalId: proposal.id,
          appointmentId,
        };
      },
      {
        isolationLevel: "Serializable",
        maxWait: 10_000,
        timeout: 30_000,
      },
    );

    // 18. Handle expected transaction outcomes.
    if (result.kind === "not-found") {
      return {
        success: false,
        message: "The appointment could not be found.",
      };
    }

    if (result.kind === "not-under-review") {
      return {
        success: false,
        message:
          "This appointment is no longer available for proposal creation. Please refresh and try again.",
      };
    }

    if (result.kind === "not-assigned") {
      return {
        success: false,
        message:
          "Assign an eligible healthcare professional before creating a proposal.",
      };
    }

    if (result.kind === "invalid-time") {
      return {
        success: false,
        message: "The proposed appointment date and time are invalid.",
      };
    }

    if (result.kind === "invalid-service-duration") {
      return {
        success: false,
        message:
          "The healthcare service does not have a valid appointment duration or buffer configuration.",
      };
    }

    if (result.kind === "missing-contact-email") {
      return {
        success: false,
        message:
          "A valid patient or designated contact email address is required to send the proposal.",
      };
    }

    if (result.kind === "outstanding-proposal") {
      return {
        success: false,
        message:
          "This appointment already has an outstanding proposal. Withdraw or resolve it before creating another.",
      };
    }

    if (result.kind === "existing-reservation") {
      return {
        success: false,
        message:
          "This appointment already has an active reservation that must be resolved before creating another proposal.",
      };
    }

    if (result.kind === "unavailable") {
      return {
        success: false,
        message: result.message,
      };
    }

    // 19. Refresh the appointment and dashboard pages.
    revalidatePath("/admin/appointments");
    revalidatePath(`/admin/appointments/${result.appointmentId}`);
    revalidatePath("/admin/dashboard");

    return {
      success: true,
      message: "Appointment proposal created and queued for email delivery.",
      proposalId: result.proposalId,
      appointmentId: result.appointmentId,
    };
  } catch (error) {
    // Handle concurrent appointment changes.
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2034"
    ) {
      return {
        success: false,
        message:
          "Another appointment change occurred at the same time. Please refresh and try again.",
      };
    }

    // PostgreSQL SQLSTATE 23P01 represents an exclusion constraint conflict.
    const errorMessage = error instanceof Error ? error.message : String(error);

    if (
      errorMessage.includes("23P01") ||
      errorMessage.includes("appointment_reservations_no_overlap")
    ) {
      return {
        success: false,
        message:
          "This appointment slot has just been reserved. Please select another available time.",
      };
    }

    console.error("Failed to create appointment proposal:", error);

    return {
      success: false,
      message: "Unable to create the appointment proposal. Please try again.",
    };
  }
}
