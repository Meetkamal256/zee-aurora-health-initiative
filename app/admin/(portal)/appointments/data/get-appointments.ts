import "server-only";

import { prisma } from "@/lib/db/prisma";
import { hasAdminPermission } from "@/lib/auth/session";

type AppointmentStatus =
  | "REQUESTED"
  | "UNDER_REVIEW"
  | "PROPOSAL_SENT"
  | "CONFIRMED"
  | "COMPLETED"
  | "CANCELLED"
  | "DECLINED"
  | "NO_SHOW"
  | "VOIDED";

type AppointmentStatusFilter = "ALL" | AppointmentStatus;

interface GetAppointmentsInput {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: AppointmentStatusFilter;
  serviceId?: string;
  date?: string;
}

const PAGE_SIZES = [10, 20, 50] as const;

const APPOINTMENT_STATUSES: AppointmentStatus[] = [
  "REQUESTED",
  "UNDER_REVIEW",
  "PROPOSAL_SENT",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
  "DECLINED",
  "NO_SHOW",
  "VOIDED",
];

const APPOINTMENT_STATUS_FILTERS: AppointmentStatusFilter[] = [
  "ALL",
  ...APPOINTMENT_STATUSES,
];

// Nigeria uses UTC+1 (Africa/Lagos).
// Convert a valid calendar date into its Lagos-day UTC boundaries.
function getLagosDayRange(dateValue: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
    return null;
  }

  const calendarDate = new Date(`${dateValue}T00:00:00.000Z`);

  if (
    Number.isNaN(calendarDate.getTime()) ||
    calendarDate.toISOString().slice(0, 10) !== dateValue
  ) {
    return null;
  }

  const [year, month, day] = dateValue.split("-").map(Number);

  const nextDay = new Date(Date.UTC(year, month - 1, day + 1));

  const nextDate = [
    nextDay.getUTCFullYear(),
    String(nextDay.getUTCMonth() + 1).padStart(2, "0"),
    String(nextDay.getUTCDate()).padStart(2, "0"),
  ].join("-");

  return {
    start: new Date(`${dateValue}T00:00:00.000+01:00`),
    end: new Date(`${nextDate}T00:00:00.000+01:00`),
  };
}

export async function getAppointments(input: GetAppointmentsInput = {}) {
  const canRead = await hasAdminPermission({
    appointments: ["read"],
  });

  if (!canRead) {
    return null;
  }

  // Validate pagination.
  const requestedPage =
    Number.isInteger(input.page) && input.page! > 0 ? input.page! : 1;

  const requestedPageSize = input.pageSize ?? 10;

  const pageSize = PAGE_SIZES.includes(
    requestedPageSize as (typeof PAGE_SIZES)[number],
  )
    ? requestedPageSize
    : 10;

  // Validate status.
  const status = APPOINTMENT_STATUS_FILTERS.includes(input.status ?? "ALL")
    ? (input.status ?? "ALL")
    : "ALL";

  // Validate and normalise filters.
  const search =
    typeof input.search === "string" ? input.search.trim().slice(0, 100) : "";

  const serviceId =
    typeof input.serviceId === "string"
      ? input.serviceId.trim().slice(0, 100)
      : "";

  const date = typeof input.date === "string" ? input.date.trim() : "";

  const dateRange = date ? getLagosDayRange(date) : null;

  // Build filters that apply to the list and filtered status counts.
  const baseWhere = {
    ...(search
      ? {
          OR: [
            {
              reference: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
            {
              patientName: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
            {
              patientEmail: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
            {
              patientPhone: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
          ],
        }
      : {}),

    ...(serviceId ? { serviceId } : {}),

    ...(dateRange
      ? {
          preferredStartAt: {
            gte: dateRange.start,
            lt: dateRange.end,
          },
        }
      : {}),
  };

  const where = {
    ...baseWhere,
    ...(status !== "ALL" ? { status } : {}),
  };

  // Retrieve filtered status counts, list count and organisation-wide counts.
  const [statusGroups, totalItems, overviewGroups, services] =
    await prisma.$transaction([
      prisma.appointment.groupBy({
        by: ["status"],
        where: baseWhere,
        orderBy: {
          status: "asc",
        },
        _count: true,
      }),

      prisma.appointment.count({
        where,
      }),

      prisma.appointment.groupBy({
        by: ["status"],
        orderBy: {
          status: "asc",
        },
        _count: true,
      }),

      // Include currently selectable services and services with
      // existing appointments, including historical/inactive services.
      prisma.healthcareService.findMany({
        where: {
          OR: [
            {
              isActive: true,
              acceptsAppointments: true,
              eligibilityStatus: "APPROVED",
            },
            {
              appointments: {
                some: {},
              },
            },
          ],
        },
        select: {
          id: true,
          name: true,
        },
        orderBy: {
          name: "asc",
        },
      }),
    ]);

  // Build status counts using the active list filters.
  const statusCounts: Record<AppointmentStatusFilter, number> = {
    ALL: 0,
    REQUESTED: 0,
    UNDER_REVIEW: 0,
    PROPOSAL_SENT: 0,
    CONFIRMED: 0,
    COMPLETED: 0,
    CANCELLED: 0,
    DECLINED: 0,
    NO_SHOW: 0,
    VOIDED: 0,
  };

  for (const group of statusGroups) {
    const count = group._count;

    if (typeof count === "number") {
      statusCounts[group.status] = count;
      statusCounts.ALL += count;
    }
  }

  // Build organisation-wide overview counts, independent of list filters.
  const allStatusCounts: Record<AppointmentStatus, number> = {
    REQUESTED: 0,
    UNDER_REVIEW: 0,
    PROPOSAL_SENT: 0,
    CONFIRMED: 0,
    COMPLETED: 0,
    CANCELLED: 0,
    DECLINED: 0,
    NO_SHOW: 0,
    VOIDED: 0,
  };

  let allAppointmentsCount = 0;

  for (const group of overviewGroups) {
    const count = group._count;

    if (typeof count === "number") {
      allStatusCounts[group.status] = count;
      allAppointmentsCount += count;
    }
  }

  const overviewCounts = {
    ALL: allAppointmentsCount,
    PENDING_REVIEW: allStatusCounts.REQUESTED + allStatusCounts.UNDER_REVIEW,
    CONFIRMED: allStatusCounts.CONFIRMED,
    CANCELLED: allStatusCounts.CANCELLED,
  };

  const totalPages = Math.ceil(totalItems / pageSize);

  const currentPage = totalPages > 0 ? Math.min(requestedPage, totalPages) : 1;

  // Retrieve only the requested page and required related information.
  const appointments = await prisma.appointment.findMany({
    where,

    select: {
      id: true,
      reference: true,
      status: true,
      source: true,
      patientName: true,
      preferredStartAt: true,
      preferredEndAt: true,
      createdAt: true,
      updatedAt: true,

      service: {
        select: {
          id: true,
          name: true,
        },
      },

      professional: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          jobTitle: true,
        },
      },

      ownerAdmin: {
        select: {
          id: true,
          name: true,
        },
      },
    },

    orderBy: [
      {
        createdAt: "desc",
      },
      {
        id: "desc",
      },
    ],

    skip: (currentPage - 1) * pageSize,
    take: pageSize,
  });

  return {
    appointments,
    services,
    totalItems,
    totalPages,
    currentPage,
    pageSize,
    statusCounts,
    overviewCounts,
    filters: {
      search,
      status,
      serviceId,
      date,
    },
  };
}
