import { describe, expect, it } from "vitest";

import { parseEmailNotificationPayload } from "@/lib/notifications/email-payload";

describe("Email notification payload", () => {
  // A valid payload with HTML and plain text should be accepted.
  it("parses a valid email payload", () => {
    const result = parseEmailNotificationPayload({
      subject: "Appointment proposal",
      html: "<p>Your appointment is ready.</p>",
      text: "Your appointment is ready.",
    });

    expect(result).toEqual({
      subject: "Appointment proposal",
      html: "<p>Your appointment is ready.</p>",
      text: "Your appointment is ready.",
    });
  });

  // Plain text is optional because HTML is sufficient for delivery.
  it("accepts a payload without plain text", () => {
    const result = parseEmailNotificationPayload({
      subject: "Appointment proposal",
      html: "<p>Your appointment is ready.</p>",
    });

    expect(result).toEqual({
      subject: "Appointment proposal",
      html: "<p>Your appointment is ready.</p>",
    });
  });

  // Non-object payloads must be rejected.
  it("rejects null, arrays and primitive values", () => {
    expect(parseEmailNotificationPayload(null)).toBeNull();
    expect(parseEmailNotificationPayload([])).toBeNull();
    expect(parseEmailNotificationPayload("invalid")).toBeNull();
    expect(parseEmailNotificationPayload(123)).toBeNull();
  });

  // Required fields must be present and non-empty.
  it("rejects missing or empty required fields", () => {
    expect(
      parseEmailNotificationPayload({
        html: "<p>Message</p>",
      }),
    ).toBeNull();

    expect(
      parseEmailNotificationPayload({
        subject: " ",
        html: "<p>Message</p>",
      }),
    ).toBeNull();

    expect(
      parseEmailNotificationPayload({
        subject: "Subject",
        html: " ",
      }),
    ).toBeNull();
  });

  // Optional text must be a string when provided.
  it("rejects an invalid plain-text field", () => {
    expect(
      parseEmailNotificationPayload({
        subject: "Subject",
        html: "<p>Message</p>",
        text: 123,
      }),
    ).toBeNull();
  });
});
