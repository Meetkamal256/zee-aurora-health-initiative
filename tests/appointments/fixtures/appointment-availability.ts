import { randomUUID } from "node:crypto";

import { AppointmentMode } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { getLagosDateTime } from "@/app/admin/(portal)/appointments/lib/appointment-availability-utils";

export async function createAppointmentAvailabilityFixture() {
  const uniqueId = randomUUID();
  
  return prisma.$transaction(
    async (tx) => {
      // Create a real user for availability exception tests.
      const user = await tx.user.create({
        data: {
          id: `availability-test-${uniqueId}`,
          name: "Appointment Availability Test",
          email: `availability-test-${uniqueId}@example.com`,
        },
      });
      
      const category = await tx.healthcareServiceCategory.create({
        data: {
          name: `Test Category ${uniqueId}`,
          slug: `test-category-${uniqueId}`,
          isActive: true,
        },
      });
      
      const professional = await tx.healthcareProfessional.create({
        data: {
          firstName: "Test",
          lastName: "Professional",
          jobTitle: "Healthcare Professional",
          profileStatus: "APPROVED",
          operationalStatus: "ACTIVE",
        },
      });
      
      const service = await tx.healthcareService.create({
        data: {
          categoryId: category.id,
          name: `Test Service ${uniqueId}`,
          slug: `test-service-${uniqueId}`,
          defaultDurationMinutes: 60,
          bufferMinutes: 15,
          eligibilityStatus: "APPROVED",
          isActive: true,
          acceptsAppointments: true,
          appointmentModes: {
            create: {
              mode: AppointmentMode.VIRTUAL,
            },
          },
        },
      });
      
      const assignment = await tx.professionalService.create({
        data: {
          professionalId: professional.id,
          serviceId: service.id,
          isActive: true,
          modes: {
            create: {
              mode: AppointmentMode.VIRTUAL,
            },
          },
        },
      });
      
      // Select a future date at 10:00 AM Lagos time.
      const now = new Date();
      const startAt = new Date(
        Date.UTC(
          now.getUTCFullYear(),
          now.getUTCMonth(),
          now.getUTCDate() + 1,
          9,
          0,
        ),
      );
      
      const endAt = new Date(startAt.getTime() + 60 * 60 * 1000);
      
      const localDateTime = getLagosDateTime(startAt);
      
      if (!localDateTime.dayOfWeek) {
        throw new Error("Could not determine the appointment weekday.");
      }
      
      // The schedule is 09:00–13:00 Lagos time.
      // This accommodates the 10:00 appointment and its 15-minute buffer.
      await tx.professionalAvailability.create({
        data: {
          professionalId: professional.id,
          mode: AppointmentMode.VIRTUAL,
          dayOfWeek: localDateTime.dayOfWeek,
          startTime: new Date(Date.UTC(1970, 0, 1, 9, 0)),
          endTime: new Date(Date.UTC(1970, 0, 1, 13, 0)),
          isActive: true,
        },
      });
      
      return {
        userId: user.id,
        categoryId: category.id,
        professionalId: professional.id,
        serviceId: service.id,
        assignmentId: assignment.id,
        locationId: null,
        mode: AppointmentMode.VIRTUAL,
        startAt,
        endAt,
      };
    },
    {
      maxWait: 10_000,
      timeout: 30_000,
    },
  );
}

export async function cleanupAppointmentAvailabilityFixture(
  fixture: Awaited<ReturnType<typeof createAppointmentAvailabilityFixture>>,
) {
  await prisma.$transaction(
    async (tx) => {
      // Remove dependent records before their parent records.
      await tx.availabilityException.deleteMany({
        where: { createdById: fixture.userId },
      });
      
      await tx.professionalAvailability.deleteMany({
        where: { professionalId: fixture.professionalId },
      });
      
      await tx.professionalServiceMode.deleteMany({
        where: { professionalServiceId: fixture.assignmentId },
      });
      
      await tx.professionalService.delete({
        where: { id: fixture.assignmentId },
      });
      
      await tx.serviceAppointmentMode.deleteMany({
        where: { serviceId: fixture.serviceId },
      });
      
      await tx.healthcareService.delete({
        where: { id: fixture.serviceId },
      });
      
      await tx.healthcareServiceCategory.delete({
        where: { id: fixture.categoryId },
      });
      
      await tx.healthcareProfessional.delete({
        where: { id: fixture.professionalId },
      });
      
      await tx.user.delete({
        where: { id: fixture.userId },
      });
    },
    {
      maxWait: 10_000,
      timeout: 30_000,
    },
  );
}
