import "server-only";

import { prisma } from "@/lib/db/prisma";
import { hasAdminPermission } from "@/lib/auth/session";

type ExceptionStatus = "ALL" | "UPCOMING" | "ONGOING" | "PAST" | "CANCELLED";

type ExceptionScope = "ALL" | "ORGANISATION" | "LOCATION" | "PROFESSIONAL";

type ExceptionType =
  | "ALL"
  | "ANNUAL_LEAVE"
  | "SICK_LEAVE"
  | "TRAINING"
  | "PERSONAL"
  | "ORGANISATION_CLOSURE"
  | "OTHER";

interface GetAvailabilityExceptionsInput {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: ExceptionStatus;
  scope?: ExceptionScope;
  type?: ExceptionType;
}

const PAGE_SIZES = [10, 20, 50] as const;

const EXCEPTION_STATUSES: ExceptionStatus[] = [
  "ALL",
  "UPCOMING",
  "ONGOING",
  "PAST",
  "CANCELLED",
];

const EXCEPTION_SCOPES: ExceptionScope[] = [
  "ALL",
  "ORGANISATION",
  "LOCATION",
  "PROFESSIONAL",
];

const EXCEPTION_TYPES: ExceptionType[] = [
  "ALL",
  "ANNUAL_LEAVE",
  "SICK_LEAVE",
  "TRAINING",
  "PERSONAL",
  "ORGANISATION_CLOSURE",
  "OTHER",
];

export async function getAvailabilityExceptions(
  input: GetAvailabilityExceptionsInput = {},
) {
  const canRead = await hasAdminPermission({
    availabilityExceptions: ["read"],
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

  // Validate filters.
  const status = EXCEPTION_STATUSES.includes(input.status ?? "ALL")
    ? (input.status ?? "ALL")
    : "ALL";

  const scope = EXCEPTION_SCOPES.includes(input.scope ?? "ALL")
    ? (input.scope ?? "ALL")
    : "ALL";

  const type = EXCEPTION_TYPES.includes(input.type ?? "ALL")
    ? (input.type ?? "ALL")
    : "ALL";

  const search =
    typeof input.search === "string" ? input.search.trim().slice(0, 100) : "";

  const now = new Date();

  // Build common filters.
  const baseWhere = {
    ...(scope === "ORGANISATION"
      ? {
          professionalId: null,
          locationId: null,
        }
      : {}),

    ...(scope === "LOCATION"
      ? {
          professionalId: null,
          locationId: {
            not: null,
          },
        }
      : {}),

    ...(scope === "PROFESSIONAL"
      ? {
          professionalId: {
            not: null,
          },
        }
      : {}),

    ...(type !== "ALL"
      ? {
          type,
        }
      : {}),

    ...(search
      ? {
          OR: [
            {
              notes: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
            {
              professional: {
                is: {
                  OR: [
                    {
                      firstName: {
                        contains: search,
                        mode: "insensitive" as const,
                      },
                    },
                    {
                      lastName: {
                        contains: search,
                        mode: "insensitive" as const,
                      },
                    },
                    {
                      jobTitle: {
                        contains: search,
                        mode: "insensitive" as const,
                      },
                    },
                  ],
                },
              },
            },
            {
              location: {
                is: {
                  name: {
                    contains: search,
                    mode: "insensitive" as const,
                  },
                },
              },
            },
          ],
        }
      : {}),
  };

  // Build date-based status filters.
  const statusWhere = {
    ...(status === "CANCELLED"
      ? {
          status: "CANCELLED" as const,
        }
      : status === "UPCOMING"
        ? {
            status: "ACTIVE" as const,
            startAt: {
              gt: now,
            },
          }
        : status === "ONGOING"
          ? {
              status: "ACTIVE" as const,
              startAt: {
                lte: now,
              },
              endAt: {
                gt: now,
              },
            }
          : status === "PAST"
            ? {
                status: "ACTIVE" as const,
                endAt: {
                  lte: now,
                },
              }
            : {}),
  };

  const where = {
    ...baseWhere,
    ...statusWhere,
  };

  // Retrieve all status counts in one batch transaction.
  const [allCount, upcomingCount, ongoingCount, pastCount, cancelledCount] =
    await prisma.$transaction([
      prisma.availabilityException.count({
        where: baseWhere,
      }),

      prisma.availabilityException.count({
        where: {
          ...baseWhere,
          status: "ACTIVE",
          startAt: {
            gt: now,
          },
        },
      }),

      prisma.availabilityException.count({
        where: {
          ...baseWhere,
          status: "ACTIVE",
          startAt: {
            lte: now,
          },
          endAt: {
            gt: now,
          },
        },
      }),

      prisma.availabilityException.count({
        where: {
          ...baseWhere,
          status: "ACTIVE",
          endAt: {
            lte: now,
          },
        },
      }),

      prisma.availabilityException.count({
        where: {
          ...baseWhere,
          status: "CANCELLED",
        },
      }),
    ]);

  const statusCounts = {
    ALL: allCount,
    UPCOMING: upcomingCount,
    ONGOING: ongoingCount,
    PAST: pastCount,
    CANCELLED: cancelledCount,
  };

  const totalItems = statusCounts[status];

  const totalPages = Math.ceil(totalItems / pageSize);

  const currentPage = totalPages > 0 ? Math.min(requestedPage, totalPages) : 1;

  // Retrieve only the requested page.
  const exceptions = await prisma.availabilityException.findMany({
    where,

    select: {
      id: true,
      professionalId: true,
      locationId: true,
      type: true,
      status: true,
      startAt: true,
      endAt: true,
      isAllDay: true,
      notes: true,
      createdAt: true,
      updatedAt: true,
      cancelledAt: true,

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
          type: true,
          city: true,
          state: true,
          country: true,
        },
      },

      createdBy: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },

      cancelledBy: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },

    orderBy: [
      {
        startAt: "desc",
      },
      {
        createdAt: "desc",
      },
    ],

    skip: (currentPage - 1) * pageSize,
    take: pageSize,
  });

  return {
    exceptions,
    totalItems,
    totalPages,
    currentPage,
    pageSize,
    statusCounts,
    filters: {
      search,
      status,
      scope,
      type,
    },
  };
}
