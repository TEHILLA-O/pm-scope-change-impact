import { log } from "@/lib/log";
import { fetchRetry } from "@/lib/net";

export async function appendSheetRow(values: string[]): Promise<{ mocked: boolean }> {
  const token = process.env.GOOGLE_SHEETS_ACCESS_TOKEN;
  const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;
  if (!token || !spreadsheetId) return { mocked: true };
  const range = process.env.GOOGLE_SHEETS_RANGE || "Decisions!A1";
  const response = await fetchRetry(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}:append?valueInputOption=USER_ENTERED`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ values: [values] }),
    },
  );
  if (!response.ok) {
    log("warn", "sheets rejected the row", { status: response.status });
    throw new Error("Sheets did not accept the row.");
  }
  return { mocked: false };
}
