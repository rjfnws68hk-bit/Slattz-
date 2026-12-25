import nodemailer from "nodemailer";

export function mailConfigured(): boolean {
  const resend = process.env.RESEND_API_KEY?.trim() ?? "";
  const smtpHost = process.env.SMTP_HOST?.trim() ?? "";
  const smtpFrom = process.env.SMTP_FROM?.trim() ?? "";
  return Boolean(resend || (smtpHost && smtpFrom));
}

export async function sendVerificationEmail(to: string, code: string): Promise<void> {
  const subject = "Confirm your Slattz email";
  const text = `Your Slattz confirmation code is ${code}. It expires in 30 minutes.`;
  const resend = process.env.RESEND_API_KEY?.trim() ?? "";
  if (resend) {
    const from = process.env.SMTP_FROM?.trim() || "Slattz <beth.t@example.com>";
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${resend}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ from, to: [to], subject, text }),
    });
    if (!response.ok) throw new Error("Could not send confirmation email");
    return;
  }

  const host = process.env.SMTP_HOST?.trim() ?? "";
  const from = process.env.SMTP_FROM?.trim() ?? "";
  if (!host || !from) throw new Error("Email delivery is not configured");
  const port = Number(process.env.SMTP_PORT?.trim() || "587");
  const user = process.env.SMTP_USER?.trim() ?? "";
  const pass = process.env.SMTP_PASS ?? "";
  const transporter = nodemailer.createTransport({
    host,
    port: Number.isInteger(port) ? port : 587,
    secure: port === 465,
    auth: user ? { user, pass } : undefined,
  });
  await transporter.sendMail({ from, to, subject, text });
}
