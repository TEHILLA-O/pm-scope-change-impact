import { log } from "@/lib/log";
import { fetchRetry } from "@/lib/net";

function encodeRaw(from: string, to: string, subject: string, body: string): string {
  const message = [
    `From: ${from}`,
    `To: ${to}`,
    `Subject: ${subject}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "",
    body,
  ].join("\r\n");
  return Buffer.from(message).toString("base64url");
}

export async function sendGmail(input: {
  to: string;
  subject: string;
  body: string;
}): Promise<{ mocked: boolean }> {
  const token = process.env.GMAIL_ACCESS_TOKEN;
  if (!token) return { mocked: true };
  const from = process.env.GMAIL_FROM || "Harbor Pine <studio@harborpine.example>";
  const response = await fetchRetry("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      raw: encodeRaw(from, input.to, input.subject, input.body),
    }),
  });
  if (!response.ok) {
    log("warn", "gmail rejected the message", { status: response.status });
    throw new Error("Gmail did not accept the message.");
  }
  return { mocked: false };
}
