import { describe, expect, it } from "vitest";

import {
  getNotificationRetryDelay,
  MAX_NOTIFICATION_ATTEMPTS,
} from "@/lib/notifications/retry-policy";

describe("Notification retry policy", () => {
  // Each failed attempt should receive the expected retry delay.
  it("returns the correct retry delays", () => {
    expect(getNotificationRetryDelay(1)).toBe(1);
    expect(getNotificationRetryDelay(2)).toBe(5);
    expect(getNotificationRetryDelay(3)).toBe(15);
    expect(getNotificationRetryDelay(4)).toBe(60);
  });
  
  // No retry should be scheduled after the maximum number of attempts.
  it("returns null after the maximum attempts", () => {
    expect(MAX_NOTIFICATION_ATTEMPTS).toBe(5);
    expect(getNotificationRetryDelay(5)).toBeNull();
  });
  
  // Invalid attempt numbers must not produce retry delays.
  it("returns null for invalid attempt numbers", () => {
    expect(getNotificationRetryDelay(0)).toBeNull();
    expect(getNotificationRetryDelay(-1)).toBeNull();
    expect(getNotificationRetryDelay(1.5)).toBeNull();
  });
});
