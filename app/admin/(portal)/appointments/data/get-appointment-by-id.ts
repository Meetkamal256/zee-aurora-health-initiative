import "server-only";

import { prisma } from "@/lib/db/prisma";
import { hasAdminPermission } from "@/lib/auth/session";

export async function getAppointmentById(id: string) {
  const canReadAppointments = await hasAdminPermission({
    appointments: ["read"],
  });

  if (!canReadAppointments) {
    return null;
  }

  const appointment = await prisma.appointment.findUnique({
    where: {
      id,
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
      professionalId: true,
      locationId: true,
      mode: true,

      preferredStartAt: true,
      preferredEndAt: true,

      serviceNameSnapshot: true,
      serviceDurationMinutesSnapshot: true,
      servicePriceAmountSnapshot: true,
      serviceCurrencySnapshot: true,
      serviceInstructionsSnapshot: true,
      servicePricingTypeSnapshot: true,

      professionalNameSnapshot: true,
      locationNameSnapshot: true,
      locationAddressSnapshot: true,
      appointmentModeSnapshot: true,

      ownerAdminId: true,
      createdById: true,

      privacyAcknowledged: true,
      privacyAcknowledgedAt: true,
      requestNotes: true,
      cancellationReason: true,

      createdAt: true,
      updatedAt: true,

      service: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },

      professional: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          jobTitle: true,
          specialty: true,
        },
      },

      location: {
        select: {
          id: true,
          name: true,
          addressLine1: true,
          city: true,
          state: true,
          country: true,
        },
      },

      ownerAdmin: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },

      createdBy: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },

      statusHistory: {
        orderBy: {
          createdAt: "desc",
        },
        select: {
          id: true,
          previousStatus: true,
          newStatus: true,
          actorType: true,
          reason: true,
          createdAt: true,
          changedBy: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },

      assignmentHistory: {
        orderBy: {
          createdAt: "desc",
        },
        select: {
          id: true,
          assignmentType: true,
          previousAdminId: true,
          newAdminId: true,
          previousProfessionalId: true,
          newProfessionalId: true,
          actorType: true,
          reason: true,
          createdAt: true,

          previousAdmin: {
            select: {
              id: true,
              name: true,
            },
          },

          newAdmin: {
            select: {
              id: true,
              name: true,
            },
          },

          previousProfessional: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },

          newProfessional: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },

          changedBy: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  });

  return appointment;
}
