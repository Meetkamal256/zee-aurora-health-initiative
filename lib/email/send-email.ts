import "server-only";

import { resend } from "@/lib/email/resend";

export const EMAIL_REQUEST_TIMEOUT_MS = 30_000;

type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text?: string;
  idempotencyKey: string;
};

export async function sendEmail(input: SendEmailInput) {
  const timeoutSignal = AbortSignal.timeout(EMAIL_REQUEST_TIMEOUT_MS);

  const { data, error } = await resend.emails.send(
    {
      from: "ZAHI <onboarding@resend.dev>",
      to: input.to,
      subject: input.subject,
      html: input.html,
      ...(input.text ? { text: input.text } : {}),
    },
    {
      idempotencyKey: input.idempotencyKey,
      signal: timeoutSignal,
    },
  );

  if (error) {
    const errorMessage = timeoutSignal.aborted
      ? `Email request timed out after ${EMAIL_REQUEST_TIMEOUT_MS / 1000} seconds.`
      : error.message;

    console.error("Email delivery failed:", errorMessage);

    return {
      success: false as const,
      error: errorMessage,
    };
  }

  return {
    success: true as const,
    messageId: data?.id,
  };
}
