import { PageIntro } from "@/components/visuals";
import { RestoreButton } from "@/components/restore-button";
import { formatDateTime } from "@/lib/format";
import { sourceLabel } from "@/lib/labels";
import { getDesk } from "@/lib/store";

const rows = [
  { key: "ai", label: "Language model", detail: "Gemini, Groq, or OpenAI write the note. With no key, studio rules write it." },
  { key: "notion", label: "Notion", detail: "Decisions are saved as pages in a database. Without a token they stay in the sample log." },
  { key: "forms", label: "Google Forms", detail: "A webhook accepts a form payload and runs the same pipeline as the web form." },
  { key: "sheets", label: "Google Sheets", detail: "Each decision can append a row. Without a token the row stays in the sample sheet." },
  { key: "slack", label: "Slack", detail: "A draft is prepared for the project channel. It sends only after Approve send." },
  { key: "gmail", label: "Gmail", detail: "A draft is prepared for the requester. It sends only after Approve send." },
] as const;

export default function IntegrationsPage() {
  const desk = getDesk();
  const status = desk.status();
  const flags: Record<string, boolean | string> = {
    ai: status.ai,
    notion: status.notion,
    forms: true,
    sheets: status.sheets,
    slack: status.slack,
    gmail: status.gmail,
  };

  return (
    <div>
      <PageIntro
        kicker="Connections"
        title="What is live, and what is sample data"
        lede="The desk runs with no keys. Connect a service only when you want the real write."
        action={<RestoreButton />}
      />
      <ul className="grid gap-3 sm:grid-cols-2">
        {rows.map((row) => {
          const value = flags[row.key];
          const connected = row.key === "forms" ? true : row.key === "ai" ? value !== "rules" : Boolean(value);
          const badge = row.key === "forms" ? "Ready" : connected ? "Connected" : "Demo";
          const detail = row.key === "ai" ? `${row.detail} Current source: ${sourceLabel[status.ai]}.` : row.detail;
          return (
            <li key={row.key} className="rounded-card border border-line bg-card p-4 shadow-card">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-serif text-xl">{row.label}</h2>
                <span className={connected ? "rounded-full bg-teal-soft px-2.5 py-1 text-xs font-medium text-teal" : "rounded-full bg-[#ece7dc] px-2.5 py-1 text-xs font-medium"}>
                  {badge}
                </span>
              </div>
              <p className="mt-2 text-sm leading-6 text-muted">{detail}</p>
            </li>
          );
        })}
      </ul>

      <section className="mt-6 rounded-card border border-line bg-card p-4 shadow-card">
        <h2 className="font-serif text-xl">Sample Notion log</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {desk.notion().slice(0, 6).map((page) => (
            <li key={page.id} className="flex flex-wrap justify-between gap-2 border-b border-line py-2 last:border-0">
              <span>{page.title}</span>
              <span className="text-muted">{page.mocked ? "Demo" : "Notion"} · {formatDateTime(page.at)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
