const RETRY_DELAYS_MINUTES = [1, 5, 15, 60] as const;

export const MAX_NOTIFICATION_ATTEMPTS = 5;

/**
 * Returns the delay before the next notification attempt.
 * Returns null when the maximum number of attempts has been reached.
 */
export function getNotificationRetryDelay(
  attemptNumber: number,
): number | null {
  if (
    !Number.isInteger(attemptNumber) ||
    attemptNumber < 1 ||
    attemptNumber >= MAX_NOTIFICATION_ATTEMPTS
  ) {
    return null;
  }

  return RETRY_DELAYS_MINUTES[attemptNumber - 1];
}
