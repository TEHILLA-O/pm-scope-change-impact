import { activeProvider } from "@/lib/ai/narrate";
import { authConfigured } from "@/lib/auth";
import { allowedOrigins } from "@/lib/headers";
import { sentryEnabled } from "@/lib/sentry";
import { storageKind } from "@/lib/storage";

export function integrationStatus() {
  return {
    storage: storageKind() as "demo" | "postgres",
    auth: authConfigured() ? ("sign_in" as const) : ("read_only" as const),
    apiKey: Boolean(process.env.DESK_API_TOKEN),
    ai: activeProvider(),
    notion: Boolean(process.env.NOTION_TOKEN && process.env.NOTION_DATABASE_ID),
    slack: Boolean(process.env.SLACK_BOT_TOKEN),
    gmail: Boolean(process.env.GMAIL_ACCESS_TOKEN),
    sheets: Boolean(process.env.GOOGLE_SHEETS_ACCESS_TOKEN && process.env.GOOGLE_SHEETS_SPREADSHEET_ID),
    formsSecret: Boolean(process.env.GOOGLE_FORMS_WEBHOOK_SECRET),
    sentry: sentryEnabled(),
    cors: allowedOrigins().length > 0 ? ("allow_list" as const) : ("same_origin" as const),
  };
}

export type IntegrationStatus = ReturnType<typeof integrationStatus>;
