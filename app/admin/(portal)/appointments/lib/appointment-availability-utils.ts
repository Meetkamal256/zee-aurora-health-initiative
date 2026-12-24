import { DayOfWeek } from "@/generated/prisma/client";

const TIME_ZONE = "Africa/Lagos";
const MILLISECONDS_PER_MINUTE = 60_000;

const DAY_OF_WEEK_MAP: Record<string, DayOfWeek> = {
  Mon: DayOfWeek.MONDAY,
  Tue: DayOfWeek.TUESDAY,
  Wed: DayOfWeek.WEDNESDAY,
  Thu: DayOfWeek.THURSDAY,
  Fri: DayOfWeek.FRIDAY,
  Sat: DayOfWeek.SATURDAY,
  Sun: DayOfWeek.SUNDAY,
};

const lagosDateTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  weekday: "short",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function isValidAppointmentInterval(
  startAt: Date,
  endAt: Date,
): boolean {
  return (
    startAt instanceof Date &&
    endAt instanceof Date &&
    !Number.isNaN(startAt.getTime()) &&
    !Number.isNaN(endAt.getTime()) &&
    endAt > startAt
  );
}

export function hasExpectedDuration(
  startAt: Date,
  endAt: Date,
  durationMinutes: number,
): boolean {
  return (
    endAt.getTime() - startAt.getTime() ===
    durationMinutes * MILLISECONDS_PER_MINUTE
  );
}

export function calculateReservedEndAt(
  endAt: Date,
  bufferMinutes: number,
): Date {
  return new Date(endAt.getTime() + bufferMinutes * MILLISECONDS_PER_MINUTE);
}

export function getLagosDateTime(date: Date) {
  const parts = lagosDateTimeFormatter.formatToParts(date);
  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );

  return {
    dateKey: `${values.year}-${values.month}-${values.day}`,
    dayOfWeek: DAY_OF_WEEK_MAP[values.weekday],
    minutes: Number(values.hour) * 60 + Number(values.minute),
  };
}

export function getDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

// Availability time fields are stored as PostgreSQL TIME values.
export function getTimeInMinutes(date: Date): number {
  return date.getUTCHours() * 60 + date.getUTCMinutes();
}

export function isWithinAvailabilityWindow(
  scheduleStart: number,
  scheduleEnd: number,
  appointmentStart: number,
  reservedEnd: number,
): boolean {
  return scheduleStart <= appointmentStart && scheduleEnd >= reservedEnd;
}
