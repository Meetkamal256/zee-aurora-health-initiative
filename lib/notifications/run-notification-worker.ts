import "server-only";

import { processNextEmailNotification } from "@/lib/notifications/process-notification-outbox";
import { recoverStaleNotifications } from "@/lib/notifications/recover-stale-notifications"; 

// Keep each execution bounded to leave time for recovery,
// database operations, and the provider response.
export const NOTIFICATION_WORKER_MAX_BATCH_SIZE = 20;
export const NOTIFICATION_WORKER_TIME_LIMIT_MS = 2 * 60 * 1000;

type WorkerStopReason = "QUEUE_EMPTY" | "BATCH_LIMIT" | "TIME_LIMIT";

export type NotificationWorkerResult = {
  recovered: number;
  requeued: number;
  recoverySent: number;
  recoveryFailed: number;
  processed: number;
  sent: number;
  retriesScheduled: number;
  failed: number;
  ownershipLost: number;
  durationMs: number;
  stopReason: WorkerStopReason;
};

/**
 * Coordinates stale notification recovery and pending email processing.
 *
 * The worker processes notifications sequentially and stops when:
 * - The queue is empty.
 * - The maximum batch size is reached.
 * - The execution time budget is reached.
 *
 * Notifications that remain pending will be picked up by a later run.
 */
export async function runNotificationWorker(): Promise<NotificationWorkerResult> {
  const startedAt = Date.now();
  
  // Recover abandoned notifications before claiming new work.
  const recovery = await recoverStaleNotifications();
  
  let processed = 0;
  let sent = 0;
  let retriesScheduled = 0;
  let failed = 0;
  let ownershipLost = 0;
  
  let stopReason: WorkerStopReason = "QUEUE_EMPTY";
  
  // Process one notification at a time to keep database and provider
  // activity controlled within this worker execution.
  while (processed < NOTIFICATION_WORKER_MAX_BATCH_SIZE) {
    // Check the time budget before starting another notification.
    // An in-progress email request is allowed to finish.
    if (Date.now() - startedAt >= NOTIFICATION_WORKER_TIME_LIMIT_MS) {
      stopReason = "TIME_LIMIT";
      break;
    }
    
    const result = await processNextEmailNotification();
    
    // No eligible notification remains in the queue.
    if (result.status === "IDLE") {
      stopReason = "QUEUE_EMPTY";
      break;
    }
    
    processed++;

    // Keep separate counts for each processing outcome.
    switch (result.status) {
      case "SENT":
        sent++;
        break;
      
      case "RETRY_SCHEDULED":
        retriesScheduled++;
        break;
      
      case "FAILED":
        failed++;
        break;
      
      case "OWNERSHIP_LOST":
        ownershipLost++;
        break;
    }
  }
  
  // Reaching the batch limit means remaining work is left for the next run.
  if (
    processed >= NOTIFICATION_WORKER_MAX_BATCH_SIZE &&
    stopReason === "QUEUE_EMPTY"
  ) {
    stopReason = "BATCH_LIMIT";
  }
  
  return {
    recovered: recovery.recovered,
    requeued: recovery.requeued,
    recoverySent: recovery.sent,
    recoveryFailed: recovery.failed,
    processed,
    sent,
    retriesScheduled,
    failed,
    ownershipLost,
    durationMs: Date.now() - startedAt,
    stopReason,
  };
}
