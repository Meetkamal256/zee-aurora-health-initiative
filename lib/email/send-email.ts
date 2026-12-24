import "server-only";

import { resend } from "@/lib/email/resend";

type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text?: string;
};

export async function sendEmail(input: SendEmailInput) {
  const { data, error } = await resend.emails.send({
    from: "ZAHI <onboarding@resend.dev>",
    to: input.to,
    subject: input.subject,
    html: input.html,
    ...(input.text ? { text: input.text } : {}),
  });

  if (error) {
    console.error("Email delivery failed:", error.message);
    
    return {
      success: false,
      error: error.message,
    };
  }
  
  return {
    success: true,
    messageId: data?.id,
  };
}
