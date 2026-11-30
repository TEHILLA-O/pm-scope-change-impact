import { log } from "@/lib/log";
import { fetchRetry } from "@/lib/net";
import type { NotionPage } from "@/lib/types";

type NotionInput = {
  title: string;
  body: string;
};

export async function saveNotionPage(input: NotionInput): Promise<NotionPage> {
  const token = process.env.NOTION_TOKEN;
  const databaseId = process.env.NOTION_DATABASE_ID;
  const titleProperty = process.env.NOTION_TITLE_PROPERTY || "Name";
  const at = new Date().toISOString();

  if (!token || !databaseId) {
    return {
      id: `notion_demo_${Date.now().toString(36)}`,
      at,
      title: input.title,
      body: input.body,
      mocked: true,
      url: null,
    };
  }

  const response = await fetchRetry("https://api.notion.com/v1/pages", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "Notion-Version": "2022-06-28",
    },
    body: JSON.stringify({
      parent: { database_id: databaseId },
      properties: {
        [titleProperty]: {
          title: [{ type: "text", text: { content: input.title.slice(0, 200) } }],
        },
      },
      children: [
        {
          object: "block",
          type: "paragraph",
          paragraph: {
            rich_text: [{ type: "text", text: { content: input.body.slice(0, 1800) } }],
          },
        },
      ],
    }),
  });

  if (!response.ok) {
    log("warn", "notion rejected the page", { status: response.status });
    throw new Error("Notion did not accept the page.");
  }

  const page = (await response.json()) as { id: string; url?: string };
  return {
    id: page.id,
    at,
    title: input.title,
    body: input.body,
    mocked: false,
    url: page.url ?? null,
  };
}
