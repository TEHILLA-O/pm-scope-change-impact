import { activeProvider } from "@/lib/ai/narrate";

export function integrationStatus() {
  return {
    ai: activeProvider(),
    notion: Boolean(process.env.NOTION_TOKEN && process.env.NOTION_DATABASE_ID),
    slack: Boolean(process.env.SLACK_BOT_TOKEN),
    gmail: Boolean(process.env.GMAIL_ACCESS_TOKEN),
    sheets: Boolean(process.env.GOOGLE_SHEETS_ACCESS_TOKEN && process.env.GOOGLE_SHEETS_SPREADSHEET_ID),
    formsSecret: Boolean(process.env.GOOGLE_FORMS_WEBHOOK_SECRET),
    apiToken: Boolean(process.env.DESK_API_TOKEN),
  };
}

export type IntegrationStatus = ReturnType<typeof integrationStatus>;
