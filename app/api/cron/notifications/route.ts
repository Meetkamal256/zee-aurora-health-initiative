import { timingSafeEqual } from "node:crypto";

import { runNotificationWorker } from "@/lib/notifications/run-notification-worker";

// Use the Node.js runtime for crypto and Prisma operations.
export const runtime = "nodejs";

// Allow enough time for the worker's two-minute processing budget
// and additional database and response overhead.
export const maxDuration = 180;

/**
 * Validates the worker authorization header using a timing-safe comparison.
 *
 * Both values must have the same length before timingSafeEqual is called.
 */
function isAuthorized(request: Request, secret: string) {
  const authorization = request.headers.get("authorization");
  
  if (!authorization) {
    return false;
  }
  
  const expected = `Bearer ${secret}`;
  
  const actualBuffer = Buffer.from(authorization);
  const expectedBuffer = Buffer.from(expected);
  
  return (
    actualBuffer.length === expectedBuffer.length &&
    timingSafeEqual(actualBuffer, expectedBuffer)
  );
}

/**
 * Runs the notification worker when called by an authenticated scheduler.
 *
 * The endpoint:
 * - Rejects requests without valid worker credentials.
 * - Executes stale notification recovery and pending email processing.
 * - Returns processing statistics without exposing internal errors.
 */
export async function GET(request: Request) {
  // 1. Ensure the worker secret is configured.
  const secret = process.env.CRON_SECRET;
  
  if (!secret || secret.length < 16) {
    console.error("Notification worker CRON_SECRET is missing or invalid.");
    
    return Response.json(
      {
        success: false,
        message: "Worker authentication is not configured.",
      },
      { status: 503 },
    );
  }
  
  // 2. Authenticate the incoming scheduler request.
  if (!isAuthorized(request, secret)) {
    return Response.json(
      {
        success: false,
        message: "Unauthorized.",
      },
      { status: 401 },
    );
  }
  
  try {
    // 3. Recover stale notifications and process eligible emails.
    const result = await runNotificationWorker();
    
    // 4. Return the worker execution summary.
    return Response.json({
      success: true,
      result,
    });
  } catch (error) {
    // Keep detailed errors in server logs rather than exposing them
    // through the public API response.
    console.error("Notification worker execution failed:", error);
    
    return Response.json(
      {
        success: false,
        message: "Notification worker execution failed.",
      },
      { status: 500 },
    );
  }
}
