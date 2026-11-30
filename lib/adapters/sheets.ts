export async function appendSheetRow(values: string[]): Promise<{ mocked: boolean }> {
  const token = process.env.GOOGLE_SHEETS_ACCESS_TOKEN;
  const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;
  if (!token || !spreadsheetId) return { mocked: true };
  const range = process.env.GOOGLE_SHEETS_RANGE || "Decisions!A1";
  const response = await fetch(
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
    const detail = await response.text();
    throw new Error(detail.slice(0, 180) || "Sheets did not accept the row.");
  }
  return { mocked: false };
}
