import "dotenv/config";

import { randomUUID } from "node:crypto";

import { sendEmail } from "@/lib/email/send-email";

const result = await sendEmail({
  to: "meetkamal256@gmail.com",
  subject: "ZAHI – Email Delivery Test",
  html: `
    <div style="font-family: Arial, sans-serif; padding: 20px;">
      <h2 style="color: #0F74BC;">Zee Aurora Health Initiative</h2>
      <p>This is a test email from the ZAHI appointment notification system.</p>
      <p>If you received this message, Resend email delivery is working.</p>
      <p>Thank you.</p>
    </div>
  `,
  text: "This is a test email from the ZAHI appointment notification system. If you received this message, Resend email delivery is working.",
  idempotencyKey: `zahi-email-test-${randomUUID()}`,
});

if (result.success) {
  console.log("Email sent successfully.");
  console.log("Resend message ID:", result.messageId);
} else {
  console.error("Email sending failed:", result.error);
  process.exitCode = 1;
}
