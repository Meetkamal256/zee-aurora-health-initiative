"use server";

import { revalidatePath } from "next/cache";

import { getAdminSession, hasAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

type AppointmentMode = "IN_PERSON" | "HOME_VISIT" | "VIRTUAL";

type AppointmentSource = "ADMIN" | "PHONE" | "EMAIL" | "WHATSAPP" | "OTHER";

type AppointmentContactType = "PATIENT" | "REPRESENTATIVE";

type CreateAppointmentInput = {
  source: AppointmentSource;
  patientName: string;
  patientEmail?: string | null;
  patientPhone: string;
  contactType: AppointmentContactType;
  contactName?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  serviceId: string;
  mode: AppointmentMode;
  locationId?: string | null;
  preferredDate?: string | null;
  preferredStartTime?: string | null;
  preferredEndTime?: string | null;
  requestNotes?: string | null;
  privacyAcknowledged?: boolean;
};

type CreateAppointmentResult = {
  success: boolean;
  message: string;
  appointmentId?: string;
};

const APPOINTMENT_SOURCES: AppointmentSource[] = [
  "ADMIN",
  "PHONE",
  "EMAIL",
  "WHATSAPP",
  "OTHER",
];

const APPOINTMENT_MODES: AppointmentMode[] = [
  "IN_PERSON",
  "HOME_VISIT",
  "VIRTUAL",
];

const CONTACT_TYPES: AppointmentContactType[] = ["PATIENT", "REPRESENTATIVE"];

function cleanString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function cleanOptionalString(value: unknown): string | null {
  return cleanString(value) || null;
}

function isValidEmail(value: string | null): boolean {
  if (!value) return true;

  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function parseLagosDateTime(dateValue: string, timeValue: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
    return null;
  }

  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(timeValue)) {
    return null;
  }

  const [year, month, day] = dateValue.split("-").map(Number);
  const [hours, minutes] = timeValue.split(":").map(Number);

  const dateCheck = new Date(Date.UTC(year, month - 1, day));

  if (
    Number.isNaN(dateCheck.getTime()) ||
    dateCheck.toISOString().slice(0, 10) !== dateValue
  ) {
    return null;
  }

  // Africa/Lagos uses UTC+01:00.
  return new Date(Date.UTC(year, month - 1, day, hours - 1, minutes));
}

export async function createAppointment(
  input: CreateAppointmentInput,
): Promise<CreateAppointmentResult> {
  // 1. Check authentication.
  const session = await getAdminSession();

  if (!session) {
    return {
      success: false,
      message: "You must be logged in to create an appointment.",
    };
  }

  // 2. Check appointment creation permission.
  const canCreate = await hasAdminPermission({
    appointments: ["create"],
  });

  if (!canCreate) {
    return {
      success: false,
      message: "You are not authorised to create appointments.",
    };
  }

  // 3. Clean submitted values.
  const source = input?.source;
  const patientName = cleanString(input?.patientName);
  const patientEmail = cleanOptionalString(input?.patientEmail);
  const patientPhone = cleanString(input?.patientPhone);

  const contactType = input?.contactType;
  const submittedContactName = cleanOptionalString(input?.contactName);
  const submittedContactEmail = cleanOptionalString(input?.contactEmail);
  const submittedContactPhone = cleanOptionalString(input?.contactPhone);

  const serviceId = cleanString(input?.serviceId);
  const mode = input?.mode;
  const locationId = cleanOptionalString(input?.locationId);

  const preferredDate = cleanString(input?.preferredDate);
  const preferredStartTime = cleanString(input?.preferredStartTime);
  const preferredEndTime = cleanString(input?.preferredEndTime);

  const requestNotes = cleanOptionalString(input?.requestNotes);
  const privacyAcknowledged = input?.privacyAcknowledged === true;

  // 4. Validate the submitted values.
  if (!APPOINTMENT_SOURCES.includes(source)) {
    return {
      success: false,
      message: "Please select a valid appointment request source.",
    };
  }

  if (!patientName) {
    return {
      success: false,
      message: "Please provide the patient's full name.",
    };
  }

  if (!patientPhone) {
    return {
      success: false,
      message: "Please provide the patient's phone number.",
    };
  }

  if (!isValidEmail(patientEmail)) {
    return {
      success: false,
      message: "Please provide a valid patient email address.",
    };
  }

  if (!CONTACT_TYPES.includes(contactType)) {
    return {
      success: false,
      message: "Please select a valid appointment contact type.",
    };
  }

  if (!APPOINTMENT_MODES.includes(mode)) {
    return {
      success: false,
      message: "Please select a valid appointment mode.",
    };
  }

  if (!serviceId) {
    return {
      success: false,
      message: "Please select a healthcare service.",
    };
  }

  if (contactType === "REPRESENTATIVE") {
    if (!submittedContactName || !submittedContactPhone) {
      return {
        success: false,
        message: "Please provide the representative's name and phone number.",
      };
    }

    if (!isValidEmail(submittedContactEmail)) {
      return {
        success: false,
        message: "Please provide a valid representative email address.",
      };
    }
  }

  // When the patient is the contact, use the patient's own details.
  const contactName =
    contactType === "PATIENT" ? patientName : submittedContactName!;

  const contactEmail =
    contactType === "PATIENT" ? patientEmail : submittedContactEmail;

  const contactPhone =
    contactType === "PATIENT" ? patientPhone : submittedContactPhone!;

  if (locationId && mode !== "IN_PERSON") {
    return {
      success: false,
      message:
        "A healthcare location can only be selected for in-person appointments.",
    };
  }

  // Preferred date and time are optional, but must be provided together.
  const hasPreferredDate = Boolean(preferredDate);
  const hasPreferredTime =
    Boolean(preferredStartTime) || Boolean(preferredEndTime);

  if (
    (hasPreferredDate && !preferredStartTime) ||
    (hasPreferredDate && !preferredEndTime) ||
    (!hasPreferredDate && hasPreferredTime)
  ) {
    return {
      success: false,
      message:
        "Please provide the preferred date, start time and end time together.",
    };
  }

  let preferredStartAt: Date | null = null;
  let preferredEndAt: Date | null = null;

  if (hasPreferredDate) {
    preferredStartAt = parseLagosDateTime(preferredDate, preferredStartTime);

    preferredEndAt = parseLagosDateTime(preferredDate, preferredEndTime);

    if (!preferredStartAt || !preferredEndAt) {
      return {
        success: false,
        message: "Please provide a valid preferred appointment date and time.",
      };
    }

    if (preferredEndAt <= preferredStartAt) {
      return {
        success: false,
        message: "The preferred end time must be later than the start time.",
      };
    }
  }

  if (requestNotes && requestNotes.length > 5000) {
    return {
      success: false,
      message: "Request notes cannot exceed 5,000 characters.",
    };
  }

  try {
    // 5. Validate the selected service and location, then create
    // the appointment and its history records in one transaction.
    const result = await prisma.$transaction(
      async (tx) => {
        const service = await tx.healthcareService.findFirst({
          where: {
            id: serviceId,
            isActive: true,
            eligibilityStatus: "APPROVED",
            acceptsAppointments: true,
          },
          select: {
            id: true,
            name: true,
            defaultDurationMinutes: true,
            preAppointmentInstructions: true,
            pricingType: true,
            priceAmount: true,
            currency: true,
            bufferMinutes: true,
            appointmentModes: {
              select: {
                mode: true,
              },
            },
          },
        });

        if (!service) {
          return {
            kind: "service-unavailable" as const,
          };
        }

        const modeAvailable = service.appointmentModes.some(
          (item) => item.mode === mode,
        );

        if (!modeAvailable) {
          return {
            kind: "mode-unavailable" as const,
          };
        }

        let location = null;

        if (locationId) {
          location = await tx.healthcareLocation.findFirst({
            where: {
              id: locationId,
              isActive: true,
            },
            select: {
              id: true,
              name: true,
              addressLine1: true,
              addressLine2: true,
              city: true,
              state: true,
              country: true,
            },
          });

          if (!location) {
            return {
              kind: "location-unavailable" as const,
            };
          }
        }

        // Create the appointment request.
        const appointment = await tx.appointment.create({
          data: {
            source,
            status: "REQUESTED",

            patientName,
            patientEmail,
            patientPhone,

            contactType,
            contactName,
            contactEmail,
            contactPhone,

            serviceId,
            mode,
            locationId,

            preferredStartAt,
            preferredEndAt,

            serviceNameSnapshot: service.name,
            serviceDurationMinutesSnapshot: service.defaultDurationMinutes,
            servicePriceAmountSnapshot: service.priceAmount,
            serviceCurrencySnapshot: service.currency,
            serviceInstructionsSnapshot: service.preAppointmentInstructions,
            servicePricingTypeSnapshot: service.pricingType,

            appointmentModeSnapshot: mode,

            locationNameSnapshot: location?.name ?? null,
            locationAddressSnapshot: location
              ? [
                  location.addressLine1,
                  location.addressLine2,
                  location.city,
                  location.state,
                  location.country,
                ]
                  .filter(Boolean)
                  .join(", ")
              : null,

            createdById: session.user.id,
            ownerAdminId: session.user.id,

            privacyAcknowledged,
            privacyAcknowledgedAt: privacyAcknowledged ? new Date() : null,

            requestNotes,
          },
          select: {
            id: true,
            reference: true,
          },
        });

        // Record the initial appointment status.
        await tx.appointmentStatusHistory.create({
          data: {
            appointmentId: appointment.id,
            previousStatus: null,
            newStatus: "REQUESTED",
            changedById: session.user.id,
            actorType: "USER",
            reason: "Appointment request created by an administrator.",
          },
        });

        // Record initial administrative ownership.
        await tx.appointmentAssignmentHistory.create({
          data: {
            appointmentId: appointment.id,
            assignmentType: "ADMIN",
            previousAdminId: null,
            newAdminId: session.user.id,
            changedById: session.user.id,
            actorType: "USER",
            reason:
              "Initial appointment ownership assigned to the creating administrator.",
          },
        });

        // Record appointment creation in the audit log.
        await tx.auditLog.create({
          data: {
            actorUserId: session.user.id,
            action: "APPOINTMENT_CREATED",
            entityType: "Appointment",
            entityId: appointment.id,
            newValues: {
              reference: appointment.reference,
              source,
              status: "REQUESTED",
              patientName,
              patientEmail,
              patientPhone,
              contactType,
              contactName,
              contactEmail,
              contactPhone,
              serviceId,
              serviceName: service.name,
              mode,
              locationId,
              preferredStartAt: preferredStartAt?.toISOString() ?? null,
              preferredEndAt: preferredEndAt?.toISOString() ?? null,
              ownerAdminId: session.user.id,
              createdById: session.user.id,
              privacyAcknowledged,
            },
          },
        });

        return {
          kind: "success" as const,
          appointmentId: appointment.id,
        };
      },
      {
        isolationLevel: "Serializable",
      },
    );

    // 6. Handle expected transaction results.
    if (result.kind === "service-unavailable") {
      return {
        success: false,
        message:
          "The selected healthcare service is no longer available for appointments.",
      };
    }

    if (result.kind === "mode-unavailable") {
      return {
        success: false,
        message:
          "The selected appointment mode is not available for this service.",
      };
    }

    if (result.kind === "location-unavailable") {
      return {
        success: false,
        message:
          "The selected healthcare location is no longer active. Please select another location.",
      };
    }

    // 7. Refresh the appointments and dashboard pages.
    revalidatePath("/admin/appointments");
    revalidatePath("/admin/dashboard");

    return {
      success: true,
      message: "Appointment request created successfully.",
      appointmentId: result.appointmentId,
    };
  } catch (error) {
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

    console.error("Failed to create appointment:", error);

    return {
      success: false,
      message: "Unable to create the appointment request. Please try again.",
    };
  }
}
