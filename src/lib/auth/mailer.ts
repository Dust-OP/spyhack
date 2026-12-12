import "server-only";
import { testUrl } from "./config";

export async function sendCode(to: string, code: string) {
  const note = "It works for 10 minutes. If you did not try to sign in, you can ignore this email.";
  const response = await fetch(testUrl("RESEND_URL") ?? "https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.MAIL_FROM,
      to: [to],
      subject: `${code} is your CyberSight sign-in code`,
      text: `Your CyberSight sign-in code is ${code}\n\n${note}`,
      html: `<div style="font-family:-apple-system,'Segoe UI',Arial,sans-serif;max-width:420px;margin:0 auto;padding:24px;color:#182341">
<p style="font-size:15px;margin:0 0 16px">Your CyberSight sign-in code is</p>
<p style="font-size:34px;font-weight:600;letter-spacing:8px;margin:0 0 16px;color:#5733b0">${code}</p>
<p style="font-size:13px;color:#475879;margin:0">${note}</p></div>`,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Resend answered ${response.status}`);
}
