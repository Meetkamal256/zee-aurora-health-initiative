import type { AppointmentMode } from "@/generated/prisma/client";

export type AppointmentAvailabilityInput = {
  appointmentId?: string;
  professionalId: string;
  serviceId: string;
  locationId: string | null;
  mode: AppointmentMode;
  startAt: Date;
  endAt: Date;
  excludeReservationId?: string;
};

export type AppointmentAvailabilityFailureReason =
  | "INVALID_APPOINTMENT_TIME"
  | "PROFESSIONAL_NOT_FOUND"
  | "PROFESSIONAL_INACTIVE"
  | "SERVICE_NOT_FOUND"
  | "SERVICE_INELIGIBLE"
  | "PROFESSIONAL_NOT_ASSIGNED"
  | "MODE_NOT_SUPPORTED"
  | "LOCATION_UNAVAILABLE"
  | "NO_AVAILABILITY"
  | "AVAILABILITY_EXCEPTION"
  | "RESERVATION_CONFLICT";

export type AppointmentAvailabilityResult =
  | {
      available: true;
    }
  | {
      available: false;
      reason: AppointmentAvailabilityFailureReason;
      message: string;
    };
