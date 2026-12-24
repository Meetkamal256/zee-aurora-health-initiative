import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockRunNotificationWorker } = vi.hoisted(() => ({
  mockRunNotificationWorker: vi.fn(),
}));

vi.mock("@/lib/notifications/run-notification-worker", () => ({
  runNotificationWorker: mockRunNotificationWorker,
}));

import { GET } from "@/app/api/cron/notifications/route";

const TEST_CRON_SECRET = "test-cron-secret-for-notification-worker";

const mockWorkerResult = {
  recovered: 1,
  requeued: 1,
  recoverySent: 0,
  recoveryFailed: 0,
  processed: 2,
  sent: 1,
  retriesScheduled: 1,
  failed: 0,
  ownershipLost: 0,
  durationMs: 1500,
  stopReason: "QUEUE_EMPTY" as const,
};

function createRequest(authorization?: string) {
  return new Request("http://localhost/api/cron/notifications", {
    method: "GET",
    ...(authorization
      ? {
          headers: {
            authorization,
          },
        }
      : {}),
  });
}

describe("Notification worker API route", () => {
  beforeEach(() => {
    mockRunNotificationWorker.mockReset();
    mockRunNotificationWorker.mockResolvedValue(mockWorkerResult);
    
    vi.stubEnv("CRON_SECRET", TEST_CRON_SECRET);
  });
  
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });
  
  it("returns 503 when the worker secret is missing", async () => {
    vi.stubEnv("CRON_SECRET", "");
    
    const response = await GET(createRequest(`Bearer ${TEST_CRON_SECRET}`));
    
    expect(response.status).toBe(503);
    
    await expect(response.json()).resolves.toEqual({
      success: false,
      message: "Worker authentication is not configured.",
    });
    
    expect(mockRunNotificationWorker).not.toHaveBeenCalled();
  });
  
  it("returns 503 when the worker secret is too short", async () => {
    vi.stubEnv("CRON_SECRET", "short");
    
    const response = await GET(createRequest("Bearer short"));
    
    expect(response.status).toBe(503);
    
    expect(mockRunNotificationWorker).not.toHaveBeenCalled();
  });
  
  it("returns 401 when the authorization header is missing", async () => {
    const response = await GET(createRequest());
    
    expect(response.status).toBe(401);
    
    await expect(response.json()).resolves.toEqual({
      success: false,
      message: "Unauthorized.",
    });
    
    expect(mockRunNotificationWorker).not.toHaveBeenCalled();
  });
  
  it("returns 401 when the supplied secret is incorrect", async () => {
    const response = await GET(createRequest("Bearer incorrect-secret"));
    
    expect(response.status).toBe(401);
    
    expect(mockRunNotificationWorker).not.toHaveBeenCalled();
  });
  
  it("runs the notification worker when authentication succeeds", async () => {
    const response = await GET(createRequest(`Bearer ${TEST_CRON_SECRET}`));
    
    expect(response.status).toBe(200);
    
    await expect(response.json()).resolves.toEqual({
      success: true,
      result: mockWorkerResult,
    });
    
    expect(mockRunNotificationWorker).toHaveBeenCalledTimes(1);
  });
  
  it("returns 500 when the notification worker throws an error", async () => {
    mockRunNotificationWorker.mockRejectedValue(
      new Error("Database connection failed."),
    );
    
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    
    const response = await GET(createRequest(`Bearer ${TEST_CRON_SECRET}`));
    
    expect(response.status).toBe(500);
    
    await expect(response.json()).resolves.toEqual({
      success: false,
      message: "Notification worker execution failed.",
    });
    
    expect(mockRunNotificationWorker).toHaveBeenCalledTimes(1);
    expect(consoleError).toHaveBeenCalled();
  });
});
