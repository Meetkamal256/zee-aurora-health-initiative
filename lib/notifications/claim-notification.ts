import "server-only";

import { randomUUID } from "node:crypto";

import { prisma } from "@/lib/db/prisma";

export async function claimNextEmailNotification() {
  const processingToken = randomUUID();
  
  const notifications = await prisma.$queryRaw<
    {
      id: string;
      type: string;
      recipientName: string | null;
      recipientEmail: string | null;
      templateKey: string;
      payload: unknown;
      idempotencyKey: string;
      processingToken: string;
    }[]
  >`
    WITH candidate AS (
      SELECT id
      FROM notification_outbox
      WHERE status = 'PENDING'::"NotificationStatus"
        AND channel = 'EMAIL'::"NotificationChannel"
        AND "scheduledAt" <= NOW()
      ORDER BY "scheduledAt" ASC, "createdAt" ASC
      FOR UPDATE SKIP LOCKED
      LIMIT 1
    )
    UPDATE notification_outbox AS notification
    SET
      status = 'PROCESSING'::"NotificationStatus",
      "processingStartedAt" = NOW(),
      "processingToken" = ${processingToken},
      "updatedAt" = NOW()
    FROM candidate
    WHERE notification.id = candidate.id
    RETURNING
      notification.id,
      notification.type::text AS type,
      notification."recipientName",
      notification."recipientEmail",
      notification."templateKey",
      notification.payload,
      notification."idempotencyKey",
      notification."processingToken"
  `;

  return notifications[0] ?? null;
}
