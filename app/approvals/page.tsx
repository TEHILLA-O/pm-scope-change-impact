import Link from "next/link";
import { PageIntro, RecommendationPill } from "@/components/visuals";
import { signedDays, signedPercent } from "@/lib/format";
import { getDesk } from "@/lib/store";

export default async function ApprovalsPage() {
  const desk = await getDesk();
  const incoming = desk.requests({ status: "incoming" });
  const names = new Map(desk.projects().map((project) => [project.id, project.name]));

  return (
    <div>
      <PageIntro
        kicker="Approvals"
        title="Waiting for a person"
        lede="The desk has already scored these. A decision is recorded only when someone chooses it. Messages stay drafts."
      />
      {incoming.length === 0 ? (
        <p className="rounded-card border border-line bg-card p-6 text-sm text-muted">The queue is clear.</p>
      ) : (
        <ul className="space-y-3">
          {incoming.map((request) => (
            <li key={request.id}>
              <Link href={`/requests/${request.id}`} className="lift block rounded-card border border-line bg-card p-4 shadow-card">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-muted">
                    {request.reference} · {names.get(request.projectId)}
                  </p>
                  <RecommendationPill kind={request.recommendation.kind} />
                </div>
                <h2 className="mt-2 font-serif text-2xl">{request.title}</h2>
                <p className="mt-2 text-sm leading-6 text-muted">{request.recommendation.summary}</p>
                <p className="mt-3 text-sm">
                  Scope {signedPercent(request.impact.scopePercent)} · Budget {signedPercent(request.impact.costPercent)} · Resources{" "}
                  {signedPercent(request.impact.resourcePercent)} · Timeline {signedDays(request.impact.scheduleDeltaDays)}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
