export async function sendSlack(input: {
  channel: string;
  text: string;
}): Promise<{ mocked: boolean }> {
  const token = process.env.SLACK_BOT_TOKEN;
  if (!token) return { mocked: true };
  const channel = process.env.SLACK_DEFAULT_CHANNEL || input.channel;
  const response = await fetch("https://slack.com/api/chat.postMessage", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ channel, text: input.text }),
  });
  const data = (await response.json()) as { ok?: boolean; error?: string };
  if (!response.ok || !data.ok) {
    throw new Error(data.error || "Slack did not accept the message.");
  }
  return { mocked: false };
}
