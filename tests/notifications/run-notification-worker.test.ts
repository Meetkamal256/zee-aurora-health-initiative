import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Define mocks before module mocking so Vitest can safely reference them.
const { mockProcessNextEmailNotification, mockRecoverStaleNotifications } =
  vi.hoisted(() => ({
    mockProcessNextEmailNotification: vi.fn(),
    mockRecoverStaleNotifications: vi.fn(),
  }));

// Mock the worker's dependencies so these tests focus only on orchestration.
// No database records or real email requests are involved.
vi.mock("@/lib/notifications/process-notification-outbox", () => ({
  processNextEmailNotification: mockProcessNextEmailNotification,
}));

vi.mock("@/lib/notifications/recover-stale-notifications", () => ({
  recoverStaleNotifications: mockRecoverStaleNotifications,
}));

import { runNotificationWorker } from "@/lib/notifications/run-notification-worker";

describe("Notification worker", () => {
  beforeEach(() => {
    // Start each test with real timers and clean dependency mocks.
    vi.useRealTimers();

    mockProcessNextEmailNotification.mockReset();
    mockRecoverStaleNotifications.mockReset();

    // By default, recovery finds no stale notifications.
    mockRecoverStaleNotifications.mockResolvedValue({
      recovered: 0,
      requeued: 0,
      sent: 0,
      failed: 0,
    });

    // By default, the processing queue is empty.
    mockProcessNextEmailNotification.mockResolvedValue({
      status: "IDLE",
    });
  });

  afterEach(() => {
    // Restore real timers even if a test fails.
    vi.useRealTimers();
  });

  // Recovery must finish before the worker starts processing new notifications.
  it("recovers stale notifications before processing pending notifications", async () => {
    // Process one notification successfully, then simulate an empty queue.
    mockProcessNextEmailNotification
      .mockResolvedValueOnce({
        status: "SENT",
        notificationId: "notification-1",
      })
      .mockResolvedValueOnce({
        status: "IDLE",
      });

    const result = await runNotificationWorker();

    expect(mockRecoverStaleNotifications).toHaveBeenCalledOnce();
    expect(mockProcessNextEmailNotification).toHaveBeenCalledTimes(2);

    // Verify the order in which both dependencies were called.
    expect(
      mockRecoverStaleNotifications.mock.invocationCallOrder[0],
    ).toBeLessThan(
      mockProcessNextEmailNotification.mock.invocationCallOrder[0],
    );

    expect(result).toMatchObject({
      recovered: 0,
      requeued: 0,
      recoverySent: 0,
      recoveryFailed: 0,
      processed: 1,
      sent: 1,
      retriesScheduled: 0,
      failed: 0,
      ownershipLost: 0,
      stopReason: "QUEUE_EMPTY",
    });
  });

  // An empty queue should stop the worker without counting a notification.
  it("stops immediately when the queue is empty", async () => {
    const result = await runNotificationWorker();

    expect(mockRecoverStaleNotifications).toHaveBeenCalledOnce();
    expect(mockProcessNextEmailNotification).toHaveBeenCalledOnce();

    expect(result).toMatchObject({
      processed: 0,
      sent: 0,
      retriesScheduled: 0,
      failed: 0,
      ownershipLost: 0,
      stopReason: "QUEUE_EMPTY",
    });
  });

  // Recovery results must be included in the worker's execution summary.
  it("includes the stale notification recovery summary", async () => {
    mockRecoverStaleNotifications.mockResolvedValue({
      recovered: 3,
      requeued: 2,
      sent: 1,
      failed: 0,
    });

    const result = await runNotificationWorker();

    expect(result).toMatchObject({
      recovered: 3,
      requeued: 2,
      recoverySent: 1,
      recoveryFailed: 0,
    });
  });

  // Each processing outcome must be counted correctly without stopping the loop.
  it("counts successful, retried, failed, and ownership-lost notifications", async () => {
    mockProcessNextEmailNotification
      .mockResolvedValueOnce({
        status: "SENT",
        notificationId: "notification-1",
      })
      .mockResolvedValueOnce({
        status: "RETRY_SCHEDULED",
        notificationId: "notification-2",
        retryAt: new Date(),
      })
      .mockResolvedValueOnce({
        status: "FAILED",
        notificationId: "notification-3",
        error: "Permanent delivery failure",
      })
      .mockResolvedValueOnce({
        status: "OWNERSHIP_LOST",
        notificationId: "notification-4",
      })
      .mockResolvedValueOnce({
        status: "IDLE",
      });

    const result = await runNotificationWorker();

    expect(result).toMatchObject({
      processed: 4,
      sent: 1,
      retriesScheduled: 1,
      failed: 1,
      ownershipLost: 1,
      stopReason: "QUEUE_EMPTY",
    });

    // IDLE is checked but is not counted as a processed notification.
    expect(mockProcessNextEmailNotification).toHaveBeenCalledTimes(5);
  });

  // The worker must not process more than its configured batch size.
  it("stops after reaching the maximum batch size", async () => {
    mockProcessNextEmailNotification.mockResolvedValue({
      status: "SENT",
      notificationId: "notification",
    });

    const result = await runNotificationWorker();

    expect(mockProcessNextEmailNotification).toHaveBeenCalledTimes(20);

    expect(result).toMatchObject({
      processed: 20,
      sent: 20,
      stopReason: "BATCH_LIMIT",
    });
  });

  // Simulate a notification taking the entire time budget.
  // The worker should finish that operation but not start another one.
  it("stops when the execution time budget is reached", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-24T10:00:00.000Z"));

    mockProcessNextEmailNotification.mockImplementationOnce(async () => {
      vi.setSystemTime(new Date(Date.now() + 2 * 60 * 1000));

      return {
        status: "SENT",
        notificationId: "notification-1",
      };
    });

    const result = await runNotificationWorker();

    expect(mockProcessNextEmailNotification).toHaveBeenCalledOnce();

    expect(result).toMatchObject({
      processed: 1,
      sent: 1,
      durationMs: 2 * 60 * 1000,
      stopReason: "TIME_LIMIT",
    });
  });

  // If recovery fails, processing must not begin because recovery is a
  // required first step in this worker execution.
  it("propagates unexpected recovery errors", async () => {
    mockRecoverStaleNotifications.mockRejectedValue(
      new Error("Recovery database error"),
    );

    await expect(runNotificationWorker()).rejects.toThrow(
      "Recovery database error",
    );

    expect(mockProcessNextEmailNotification).not.toHaveBeenCalled();
  });

  // Unexpected processing errors must reach the caller rather than being
  // silently swallowed or incorrectly counted as delivery failures.
  it("propagates unexpected processing errors", async () => {
    mockProcessNextEmailNotification.mockRejectedValue(
      new Error("Notification processing database error"),
    );

    await expect(runNotificationWorker()).rejects.toThrow(
      "Notification processing database error",
    );
  });
});
