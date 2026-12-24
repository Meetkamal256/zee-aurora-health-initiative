export type EmailNotificationPayload = {
  subject: string;
  html: string;
  text?: string;
};

export function parseEmailNotificationPayload(
  payload: unknown,
): EmailNotificationPayload | null {
  if (
    typeof payload !== "object" ||
    payload === null ||
    Array.isArray(payload)
  ) {
    return null;
  }

  const value = payload as Record<string, unknown>;

  if (
    typeof value.subject !== "string" ||
    !value.subject.trim() ||
    typeof value.html !== "string" ||
    !value.html.trim()
  ) {
    return null;
  }

  if (value.text !== undefined && typeof value.text !== "string") {
    return null;
  }

  return {
    subject: value.subject,
    html: value.html,
    ...(typeof value.text === "string" ? { text: value.text } : {}),
  };
}
