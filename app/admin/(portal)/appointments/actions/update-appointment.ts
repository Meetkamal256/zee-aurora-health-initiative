"use server";

import { revalidatePath } from "next/cache";

import { getAdminSession, hasAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

type AppointmentMode = "IN_PERSON" | "HOME_VISIT" | "VIRTUAL";

type AppointmentSource =
  | "WEBSITE"
  | "ADMIN"
  | "PHONE"
  | "EMAIL"
  | "WHATSAPP"
  | "OTHER";

type AppointmentContactType = "PATIENT" | "REPRESENTATIVE";

type UpdateAppointmentInput = {
  appointmentId: string;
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
};

type UpdateAppointmentResult = {
  success: boolean;
  message: string;
  appointmentId?: string;
};

const APPOINTMENT_SOURCES: AppointmentSource[] = [
  "WEBSITE",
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

const EDITABLE_STATUSES = ["REQUESTED", "UNDER_REVIEW"] as const;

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

export async function updateAppointment(
  input: UpdateAppointmentInput,
): Promise<UpdateAppointmentResult> {
  // 1. Check authentication.
  const session = await getAdminSession();

  if (!session) {
    return {
      success: false,
      message: "You must be logged in to update an appointment.",
    };
  }

  // 2. Check appointment update permission.
  const canUpdate = await hasAdminPermission({
    appointments: ["update"],
  });

  if (!canUpdate) {
    return {
      success: false,
      message: "You are not authorised to update appointments.",
    };
  }

  // 3. Clean submitted values.
  const appointmentId = cleanString(input?.appointmentId);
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

  // 4. Validate submitted values.
  if (!appointmentId) {
    return {
      success: false,
      message: "Invalid appointment.",
    };
  }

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
    // 5. Validate the existing appointment and submitted records,
    // then update the appointment and audit log in one transaction.
    const result = await prisma.$transaction(
      async (tx) => {
        const existingAppointment = await tx.appointment.findUnique({
          where: {
            id: appointmentId,
          },
          select: {
            id: true,
            reference: true,
            source: true,
            status: true,
            patientName: true,
            patientEmail: true,
            patientPhone: true,
            contactType: true,
            contactName: true,
            contactEmail: true,
            contactPhone: true,
            serviceId: true,
            mode: true,
            locationId: true,
            preferredStartAt: true,
            preferredEndAt: true,
            serviceNameSnapshot: true,
            serviceDurationMinutesSnapshot: true,
            servicePriceAmountSnapshot: true,
            serviceCurrencySnapshot: true,
            serviceInstructionsSnapshot: true,
            servicePricingTypeSnapshot: true,
            locationNameSnapshot: true,
            locationAddressSnapshot: true,
            appointmentModeSnapshot: true,
            requestNotes: true,
          },
        });

        if (!existingAppointment) {
          return {
            kind: "not-found" as const,
          };
        }

        if (
          !EDITABLE_STATUSES.includes(
            existingAppointment.status as (typeof EDITABLE_STATUSES)[number],
          )
        ) {
          return {
            kind: "not-editable" as const,
          };
        }

        // Fetch the selected service, including inactive services.
        // This allows an unchanged existing service to remain selected.
        const service = await tx.healthcareService.findUnique({
          where: {
            id: serviceId,
          },
          select: {
            id: true,
            name: true,
            defaultDurationMinutes: true,
            preAppointmentInstructions: true,
            pricingType: true,
            priceAmount: true,
            currency: true,
            isActive: true,
            eligibilityStatus: true,
            acceptsAppointments: true,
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

        const serviceChanged = serviceId !== existingAppointment.serviceId;

        const modeChanged = mode !== existingAppointment.mode;

        const requiresServiceValidation = serviceChanged || modeChanged;

        // Only enforce current service eligibility when the service
        // or appointment mode has actually been changed.
        if (
          requiresServiceValidation &&
          (!service.isActive ||
            service.eligibilityStatus !== "APPROVED" ||
            !service.acceptsAppointments)
        ) {
          return {
            kind: "service-unavailable" as const,
          };
        }

        if (
          requiresServiceValidation &&
          !service.appointmentModes.some((item) => item.mode === mode)
        ) {
          return {
            kind: "mode-unavailable" as const,
          };
        }

        // Preserve existing service snapshots when the service itself
        // has not changed. Refresh them when a different service is selected.
        const serviceNameSnapshot = serviceChanged
          ? service.name
          : existingAppointment.serviceNameSnapshot;

        const serviceDurationMinutesSnapshot = serviceChanged
          ? service.defaultDurationMinutes
          : existingAppointment.serviceDurationMinutesSnapshot;

        const servicePriceAmountSnapshot = serviceChanged
          ? service.priceAmount
          : existingAppointment.servicePriceAmountSnapshot;

        const serviceCurrencySnapshot = serviceChanged
          ? service.currency
          : existingAppointment.serviceCurrencySnapshot;

        const serviceInstructionsSnapshot = serviceChanged
          ? service.preAppointmentInstructions
          : existingAppointment.serviceInstructionsSnapshot;

        const servicePricingTypeSnapshot = serviceChanged
          ? service.pricingType
          : existingAppointment.servicePricingTypeSnapshot;

        // Fetch the selected location even when inactive.
        // An unchanged inactive location can remain on the appointment.
        const location = locationId
          ? await tx.healthcareLocation.findUnique({
              where: {
                id: locationId,
              },
              select: {
                id: true,
                name: true,
                addressLine1: true,
                addressLine2: true,
                city: true,
                state: true,
                country: true,
                isActive: true,
              },
            })
          : null;

        const locationChanged = locationId !== existingAppointment.locationId;

        if (
          locationId &&
          (!location || (locationChanged && !location.isActive))
        ) {
          return {
            kind: "location-unavailable" as const,
          };
        }

        // Preserve existing location snapshots unless the location changes.
        const locationNameSnapshot = locationChanged
          ? (location?.name ?? null)
          : existingAppointment.locationNameSnapshot;

        const locationAddressSnapshot = locationChanged
          ? location
            ? [
                location.addressLine1,
                location.addressLine2,
                location.city,
                location.state,
                location.country,
              ]
                .filter(Boolean)
                .join(", ")
            : null
          : existingAppointment.locationAddressSnapshot;

        // Update the appointment without changing its status,
        // creator, administrative owner or professional assignment.
        const updatedAppointment = await tx.appointment.update({
          where: {
            id: appointmentId,
          },
          data: {
            source,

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

            serviceNameSnapshot,
            serviceDurationMinutesSnapshot,
            servicePriceAmountSnapshot,
            serviceCurrencySnapshot,
            serviceInstructionsSnapshot,
            servicePricingTypeSnapshot,

            appointmentModeSnapshot: mode,

            locationNameSnapshot,
            locationAddressSnapshot,

            requestNotes,
          },
          select: {
            id: true,
            reference: true,
          },
        });

        // Record the previous and updated values.
        await tx.auditLog.create({
          data: {
            actorUserId: session.user.id,
            action: "APPOINTMENT_UPDATED",
            entityType: "Appointment",
            entityId: updatedAppointment.id,

            previousValues: {
              source: existingAppointment.source,
              status: existingAppointment.status,

              patientName: existingAppointment.patientName,
              patientEmail: existingAppointment.patientEmail,
              patientPhone: existingAppointment.patientPhone,

              contactType: existingAppointment.contactType,
              contactName: existingAppointment.contactName,
              contactEmail: existingAppointment.contactEmail,
              contactPhone: existingAppointment.contactPhone,

              serviceId: existingAppointment.serviceId,
              serviceName: existingAppointment.serviceNameSnapshot,
              mode: existingAppointment.mode,
              appointmentModeSnapshot:
                existingAppointment.appointmentModeSnapshot,
              locationId: existingAppointment.locationId,

              preferredStartAt:
                existingAppointment.preferredStartAt?.toISOString() ?? null,
              preferredEndAt:
                existingAppointment.preferredEndAt?.toISOString() ?? null,

              serviceDurationMinutes:
                existingAppointment.serviceDurationMinutesSnapshot,
              servicePriceAmount:
                existingAppointment.servicePriceAmountSnapshot?.toString() ??
                null,
              serviceCurrency: existingAppointment.serviceCurrencySnapshot,
              serviceInstructions:
                existingAppointment.serviceInstructionsSnapshot,
              servicePricingType:
                existingAppointment.servicePricingTypeSnapshot,

              locationName: existingAppointment.locationNameSnapshot,
              locationAddress: existingAppointment.locationAddressSnapshot,

              requestNotes: existingAppointment.requestNotes,
            },

            newValues: {
              reference: updatedAppointment.reference,
              source,

              patientName,
              patientEmail,
              patientPhone,

              contactType,
              contactName,
              contactEmail,
              contactPhone,

              serviceId,
              serviceName: serviceNameSnapshot,
              mode,
              appointmentModeSnapshot: mode,
              locationId,

              preferredStartAt: preferredStartAt?.toISOString() ?? null,
              preferredEndAt: preferredEndAt?.toISOString() ?? null,

              serviceDurationMinutes: serviceDurationMinutesSnapshot,
              servicePriceAmount:
                servicePriceAmountSnapshot?.toString() ?? null,
              serviceCurrency: serviceCurrencySnapshot,
              serviceInstructions: serviceInstructionsSnapshot,
              servicePricingType: servicePricingTypeSnapshot,

              locationName: locationNameSnapshot,
              locationAddress: locationAddressSnapshot,

              requestNotes,
            },
          },
        });

        return {
          kind: "success" as const,
          appointmentId: updatedAppointment.id,
        };
      },
      {
        isolationLevel: "Serializable",
      },
    );

    // 6. Handle expected transaction results.
    if (result.kind === "not-found") {
      return {
        success: false,
        message: "The appointment could not be found.",
      };
    }

    if (result.kind === "not-editable") {
      return {
        success: false,
        message:
          "This appointment can no longer be edited. Only requested and under-review appointments can be updated.",
      };
    }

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

    // 7. Refresh the appointments, details and dashboard pages.
    revalidatePath("/admin/appointments");
    revalidatePath(`/admin/appointments/${result.appointmentId}`);
    revalidatePath("/admin/dashboard");

    return {
      success: true,
      message: "Appointment updated successfully.",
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

    console.error("Failed to update appointment:", error);

    return {
      success: false,
      message: "Unable to update the appointment. Please try again.",
    };
  }
}
