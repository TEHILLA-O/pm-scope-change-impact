import Link from "next/link";
import { PageIntro } from "@/components/visuals";
import { formatDateTime } from "@/lib/format";
import { getDesk } from "@/lib/store";

export default async function AuditPage() {
  const desk = await getDesk();
  const audit = desk.audit();
  const requests = new Map(desk.requests().map((request) => [request.id, request]));

  return (
    <div>
      <PageIntro
        kicker="Audit"
        title="Who decided, and when"
        lede="Analysis, human decisions, and released drafts are kept in order. Notion pages are noted when a decision is stored."
      />
      {audit.length === 0 ? (
        <p className="rounded-card border border-line bg-card p-6 text-sm text-muted">The log is empty.</p>
      ) : null}
      <ol className="space-y-3">
        {audit.map((entry) => {
          const request = requests.get(entry.requestId);
          return (
            <li key={entry.id} className="rounded-card border border-line bg-card p-4 shadow-card">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-medium">
                  {entry.action}
                  <span className="font-normal text-muted"> · {entry.actor}</span>
                </p>
                <time className="text-xs text-muted" dateTime={entry.at}>
                  {formatDateTime(entry.at)}
                </time>
              </div>
              {request ? (
                <p className="mt-1 text-sm">
                  <Link href={`/requests/${request.id}`} className="underline decoration-line underline-offset-4">
                    {request.reference} {request.title}
                  </Link>
                </p>
              ) : null}
              <p className="mt-2 text-sm leading-6 text-muted">{entry.note}</p>
              {entry.notionPageId ? (
                <p className="mt-2 text-xs text-muted">
                  {entry.notionMocked ? "Sample Notion page" : "Notion page"} {entry.notionPageId}
                </p>
              ) : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
