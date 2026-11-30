import Link from "next/link";
import { notFound } from "next/navigation";
import { ApprovalActions } from "@/components/approval-actions";
import { DraftList } from "@/components/draft-actions";
import {
  BudgetNote,
  Card,
  Gauge,
  Heatmap,
  ImpactTiles,
  MoneyLine,
  PathChain,
  RecommendationPill,
  RequestMeta,
  ScoreBar,
  StatusPill,
  WordingNote,
} from "@/components/visuals";
import { formatDate, formatDateTime, formatMoney, signedPercent } from "@/lib/format";
import { decisionStatus, recommendationLabel } from "@/lib/labels";
import { pageAccess } from "@/lib/access";
import { getDesk } from "@/lib/store";
import { cn } from "@/lib/cn";

const views = [
  { id: "reading", label: "Reading" },
  { id: "path", label: "Path" },
  { id: "messages", label: "Messages" },
  { id: "log", label: "Log" },
] as const;

export default async function RequestPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ view?: string }>;
}) {
  const { id } = await params;
  const { view } = await searchParams;
  const desk = await getDesk();
  const access = await pageAccess();
  const request = desk.request(id);
  if (!request) notFound();
  const project = desk.project(request.projectId);
  if (!project) notFound();
  const current = views.some((item) => item.id === view) ? view! : "reading";
  const people = desk.people().map((person) => ({ id: person.id, name: person.name, role: person.role }));
  const audit = desk.audit(request.id);
  const drafts = desk.drafts(request.id).slice().sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  const differs = request.status !== "incoming" && request.status !== decisionStatus(request.recommendation.kind);
  const touched = request.impact.people.filter((person) => person.extra > 0 || project.team.some((member) => member.personId === person.personId));

  return (
    <div>
      <p className="text-sm text-muted">
        <Link href={`/projects/${project.id}`} className="underline decoration-line underline-offset-4">
          {project.name}
        </Link>
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <StatusPill status={request.status} />
        <span className="text-sm text-muted">{request.reference}</span>
      </div>
      <h1 className="mt-3 max-w-3xl font-serif text-4xl leading-tight tracking-tight">{request.title}</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">{request.effects.description}</p>

      <div className="mt-6 flex gap-2 overflow-x-auto border-b border-line">
        {views.map((item) => {
          const href = item.id === "reading" ? `/requests/${request.id}` : `/requests/${request.id}?view=${item.id}`;
          const active = current === item.id;
          return (
            <Link
              key={item.id}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn("shrink-0 px-3 py-2 text-sm", active ? "border-b-2 border-amber font-medium text-ink" : "text-muted")}
            >
              {item.label}
            </Link>
          );
        })}
      </div>

      {current === "reading" ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-12">
          <Card className="lg:col-span-4" delay={0}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-serif text-xl">Change request</h2>
              <StatusPill status={request.status} />
            </div>
            <RequestMeta request={request} />
          </Card>
          <Card className="lg:col-span-8" delay={40}>
            <h2 className="font-serif text-xl">Impact analysis</h2>
            <div className="mt-4">
              <ImpactTiles impact={request.impact} />
            </div>
            <BudgetNote
              approved={project.budgetApproved}
              spent={project.budgetSpent}
              contingency={project.contingency}
              cost={request.impact.costDelta}
              end={request.impact.proposedEnd}
            />
          </Card>
          <Card className="lg:col-span-5" delay={90}>
            <h2 className="font-serif text-xl">Impact scores</h2>
            <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row sm:items-center">
              <Gauge score={request.impact.overallScore} />
              <div className="w-full space-y-3">
                <ScoreBar label="Scope" score={request.impact.scopeScore} />
                <ScoreBar label="Budget" score={request.impact.costScore} />
                <ScoreBar label="Resources" score={request.impact.resourceScore} />
                <ScoreBar label="Timeline" score={request.impact.scheduleScore} />
              </div>
            </div>
          </Card>
          <Card className="lg:col-span-7" delay={130}>
            <h2 className="font-serif text-xl">Risk assessment</h2>
            <div className="mt-4">
              <Heatmap risk={request.risk} />
            </div>
          </Card>
          <Card className="lg:col-span-12" delay={170}>
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-2xl">
                <p className="text-sm text-muted">Recommendation</p>
                <div className="mt-2">
                  <RecommendationPill kind={request.recommendation.kind} />
                </div>
                <p className="mt-3 text-sm leading-6">{request.recommendation.summary}</p>
                <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-6 text-muted">
                  {request.recommendation.reasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
                {request.recommendation.conditions.length > 0 ? (
                  <div className="mt-4">
                    <p className="text-sm font-medium">Conditions</p>
                    <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-6">
                      {request.recommendation.conditions.map((condition) => (
                        <li key={condition}>{condition}</li>
                      ))}
                    </ol>
                  </div>
                ) : null}
                {differs ? (
                  <p className="mt-3 text-sm text-rose">
                    The recorded decision differs from the desk reading of {recommendationLabel[request.recommendation.kind]}.
                  </p>
                ) : null}
                <div className="mt-3">
                  <WordingNote source={request.recommendation.source} />
                </div>
              </div>
              <ApprovalActions
                requestId={request.id}
                recommendation={request.recommendation.kind}
                people={people}
                canWrite={access.canWrite}
                mode={access.mode}
              />
            </div>
          </Card>
        </div>
      ) : null}

      {current === "path" ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Card>
            <h2 className="font-serif text-xl">Before</h2>
            <p className="mt-1 text-sm text-muted">{request.impact.baselineDuration} days · finish {formatDate(request.impact.baselineEnd)}</p>
            <div className="mt-4">
              <PathChain names={request.impact.criticalNamesBefore} />
            </div>
          </Card>
          <Card>
            <h2 className="font-serif text-xl">After</h2>
            <p className="mt-1 text-sm text-muted">{request.impact.proposedDuration} days · finish {formatDate(request.impact.proposedEnd)}</p>
            <div className="mt-4">
              <PathChain names={request.impact.criticalNamesAfter} />
            </div>
          </Card>
          <Card className="lg:col-span-2">
            <h2 className="font-serif text-xl">What moved</h2>
            <div className="mt-3 space-y-2 text-sm">
              <MoneyLine label="Schedule delta" value={`${request.impact.scheduleDeltaDays} days`} />
              <MoneyLine label="Added tasks" value={request.impact.addedTaskNames.join(", ") || "None"} />
              <MoneyLine
                label="Extended tasks"
                value={
                  request.impact.slippedTasks.length
                    ? request.impact.slippedTasks.map((task) => `${task.name} plus ${task.extraDays} days`).join(", ")
                    : "None"
                }
              />
              <MoneyLine label="Scope" value={signedPercent(request.impact.scopePercent)} />
              <MoneyLine label="Cost" value={formatMoney(request.impact.costDelta)} />
            </div>
            <h3 className="mb-3 mt-6 font-serif text-lg">Weekly load</h3>
            <ul className="space-y-3">
              {touched.map((person) => (
                <li key={person.personId}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>
                      {person.name}
                      <span className="text-muted"> · {person.role}</span>
                    </span>
                    <span className="tabular-nums text-muted">
                      {Math.round(person.loadAfter * 100)} percent
                      {person.extra > 0 ? ` · plus ${person.extra}h` : ""}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-[#efe8dc]">
                    <div
                      className={cn("h-full origin-left rounded-full", person.loadAfter >= 1 ? "bg-rose" : "bg-teal")}
                      style={{ width: `${Math.min(100, person.loadAfter * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      ) : null}

      {current === "messages" ? (
        <Card className="mt-4">
          <h2 className="font-serif text-xl">Drafts</h2>
          <p className="mt-1 text-sm leading-6 text-muted">
            Slack and email stay here until a person approves the send. Recording a decision does not send them.
          </p>
          <div className="mt-4">
            <DraftList drafts={drafts} people={people} canWrite={access.canWrite} mode={access.mode} />
          </div>
        </Card>
      ) : null}

      {current === "log" ? (
        <Card className="mt-4">
          <h2 className="font-serif text-xl">Audit log</h2>
          <ol className="mt-4 space-y-4">
            {audit.map((entry) => (
              <li key={entry.id} className="border-l-2 border-amber pl-4">
                <p className="text-sm font-medium">
                  {entry.action} · {entry.actor}
                </p>
                <p className="text-xs text-muted">{formatDateTime(entry.at)}</p>
                <p className="mt-1 text-sm leading-6">{entry.note}</p>
                {entry.notionPageId ? (
                  <p className="mt-1 text-xs text-muted">
                    {entry.notionMocked ? "Saved in the sample Notion log." : "Saved in Notion."}
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        </Card>
      ) : null}
    </div>
  );
}
