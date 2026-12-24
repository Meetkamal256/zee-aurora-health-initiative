import { describe, expect, it } from "vitest";

import {
  calculateReservedEndAt,
  getLagosDateTime,
  hasExpectedDuration,
  isValidAppointmentInterval,
  isWithinAvailabilityWindow,
} from "../../../app/admin/(portal)/appointments/lib/appointment-availability-utils";

describe("isValidAppointmentInterval", () => {
  it("accepts a valid appointment interval", () => {
    expect(
      isValidAppointmentInterval(
        new Date("2027-01-05T09:00:00.000Z"),
        new Date("2027-01-05T10:00:00.000Z"),
      ),
    ).toBe(true);
  });

  it("rejects an end time before the start time", () => {
    expect(
      isValidAppointmentInterval(
        new Date("2027-01-05T10:00:00.000Z"),
        new Date("2027-01-05T09:00:00.000Z"),
      ),
    ).toBe(false);
  });

  it("rejects an invalid date", () => {
    expect(
      isValidAppointmentInterval(
        new Date("invalid"),
        new Date("2027-01-05T10:00:00.000Z"),
      ),
    ).toBe(false);
  });
});

describe("hasExpectedDuration", () => {
  it("accepts the expected appointment duration", () => {
    expect(
      hasExpectedDuration(
        new Date("2027-01-05T09:00:00.000Z"),
        new Date("2027-01-05T10:00:00.000Z"),
        60,
      ),
    ).toBe(true);
  });

  it("rejects an incorrect appointment duration", () => {
    expect(
      hasExpectedDuration(
        new Date("2027-01-05T09:00:00.000Z"),
        new Date("2027-01-05T09:45:00.000Z"),
        60,
      ),
    ).toBe(false);
  });
});

describe("calculateReservedEndAt", () => {
  it("adds the service buffer after the appointment", () => {
    const endAt = new Date("2027-01-05T10:00:00.000Z");

    const reservedEndAt = calculateReservedEndAt(endAt, 15);

    expect(reservedEndAt.toISOString()).toBe("2027-01-05T10:15:00.000Z");
  });

  it("does not change the original appointment end time", () => {
    const endAt = new Date("2027-01-05T10:00:00.000Z");

    calculateReservedEndAt(endAt, 15);

    expect(endAt.toISOString()).toBe("2027-01-05T10:00:00.000Z");
  });
});

describe("getLagosDateTime", () => {
  it("converts a UTC instant to Lagos local time", () => {
    const result = getLagosDateTime(new Date("2027-01-05T09:00:00.000Z"));

    expect(result).toEqual({
      dateKey: "2027-01-05",
      dayOfWeek: "TUESDAY",
      minutes: 600,
    });
  });

  it("uses the correct Lagos date when UTC and Lagos dates differ", () => {
    const result = getLagosDateTime(new Date("2027-01-04T23:30:00.000Z"));

    expect(result.dateKey).toBe("2027-01-05");
    expect(result.minutes).toBe(30);
  });
});

describe("isWithinAvailabilityWindow", () => {
  it("accepts an appointment and buffer that fit the schedule", () => {
    expect(isWithinAvailabilityWindow(540, 675, 600, 675)).toBe(true);
  });

  it("allows the reserved interval to end exactly at schedule end", () => {
    expect(isWithinAvailabilityWindow(540, 675, 600, 675)).toBe(true);
  });

  it("rejects an appointment whose buffer exceeds schedule end", () => {
    expect(isWithinAvailabilityWindow(540, 660, 600, 675)).toBe(false);
  });
});
