import Link from "next/link";
import type { ReactNode } from "react";
import { formatDate, formatMoney, signedDays, signedPercent } from "@/lib/format";
import {
  priorityLabel,
  recommendationLabel,
  riskLabel,
  sourceChannelLabel,
  sourceLabel,
  statusLabel,
  typeLabel,
} from "@/lib/labels";
import type { ChangeRequest, ImpactAnalysis, RecommendationKind, RequestStatus, RiskAssessment, RiskLevel } from "@/lib/types";
import { cn } from "@/lib/cn";

export function Card({
  className,
  children,
  delay = 0,
}: {
  className?: string;
  children: ReactNode;
  delay?: number;
}) {
  return (
    <section
      className={cn("rise rounded-card border border-line bg-card p-4 shadow-card sm:p-5", className)}
      style={{ animationDelay: `${delay}ms` }}
    >
      {children}
    </section>
  );
}

export function PageIntro({
  kicker,
  title,
  lede,
  action,
}: {
  kicker: string;
  title: string;
  lede?: string;
  action?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        <p className="text-sm text-muted">{kicker}</p>
        <h1 className="mt-1 font-serif text-[2rem] leading-tight tracking-tight text-ink sm:text-4xl">{title}</h1>
        {lede ? <p className="mt-2 text-sm leading-6 text-muted">{lede}</p> : null}
      </div>
      {action}
    </header>
  );
}

const statusTone: Record<RequestStatus, string> = {
  incoming: "bg-amber-soft text-[#8a5a10]",
  approved: "bg-teal-soft text-teal",
  approved_with_conditions: "bg-amber-soft text-[#8a5a10]",
  deferred: "bg-[#ece7dc] text-ink",
  rejected: "bg-rose-soft text-rose",
};

const recommendationTone: Record<RecommendationKind, string> = {
  approve: "bg-teal text-white",
  approve_with_conditions: "bg-amber text-navy",
  defer: "bg-[#ece7dc] text-ink",
  reject: "bg-rose text-white",
};

export function StatusPill({ status }: { status: RequestStatus }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium", statusTone[status])}>
      {statusLabel[status]}
    </span>
  );
}

export function RecommendationPill({ kind }: { kind: RecommendationKind }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium", recommendationTone[kind])}>
      {recommendationLabel[kind]}
    </span>
  );
}

export function Gauge({ score }: { score: number }) {
  const radius = 52;
  const full = 2 * Math.PI * radius;
  const offset = full - (Math.max(0, Math.min(100, score)) / 100) * full;
  return (
    <div className="relative h-36 w-36" role="img" aria-label={`Impact score ${score} out of 100`}>
      <svg viewBox="0 0 140 140" className="h-full w-full">
        <circle cx="70" cy="70" r={radius} stroke="#efe8dc" strokeWidth="10" fill="none" />
        <circle
          className="gauge-arc"
          cx="70"
          cy="70"
          r={radius}
          stroke="#e08a1e"
          strokeWidth="10"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={full}
          strokeDashoffset={offset}
          transform="rotate(-90 70 70)"
          style={{ ["--gauge-full" as string]: full }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-serif text-4xl leading-none text-ink">{score}</span>
        <span className="mt-1 text-xs text-muted">of 100</span>
      </div>
    </div>
  );
}

export function ScoreBar({ label, score }: { label: string; score: number }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-sm">
        <span>{label}</span>
        <span className="tabular-nums text-muted">{score}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-[#efe8dc]">
        <div className="bar-fill h-full rounded-full bg-amber" style={{ transform: `scaleX(${score / 100})` }} />
      </div>
    </div>
  );
}

const zoneTone = ["bg-[#f3d48a]", "bg-[#f0b56a]", "bg-[#e08a4a]", "bg-[#d7e7cf]", "bg-[#f6e7b0]", "bg-[#f0b56a]", "bg-[#e7f2df]", "bg-[#d7e7cf]", "bg-[#f6e7b0]"];

function riskCell(level: RiskLevel): { row: number; col: number } {
  if (level === "high") return { row: 0, col: 2 };
  if (level === "medium") return { row: 1, col: 1 };
  return { row: 2, col: 0 };
}

export function Heatmap({ risk }: { risk: RiskAssessment }) {
  const marks = [
    { key: "D", label: "Delivery", level: risk.delivery },
    { key: "C", label: "Cost", level: risk.cost },
    { key: "R", label: "Resources", level: risk.resource },
    { key: "S", label: "Scope", level: risk.scope },
  ];
  return (
    <div>
      <div className="grid grid-cols-[auto_1fr] gap-3">
        <div className="flex flex-col justify-between py-1 text-[10px] uppercase tracking-wide text-muted">
          <span>High</span>
          <span>Low</span>
        </div>
        <div>
          <div className="grid grid-cols-3 gap-1.5" aria-hidden="true">
            {zoneTone.map((tone, index) => {
              const row = Math.floor(index / 3);
              const col = index % 3;
              const here = marks.filter((mark) => {
                const cell = riskCell(mark.level);
                return cell.row === row && cell.col === col;
              });
              return (
                <div key={tone + index} className={cn("relative flex h-12 items-center justify-center rounded-xl", tone)}>
                  {here.map((mark, markIndex) => (
                    <span
                      key={mark.key}
                      className="absolute left-1/2 top-1/2 flex h-5 w-5 items-center justify-center rounded-full bg-navy text-[10px] font-medium text-white"
                      style={{
                        transform: `translate(calc(-50% + ${(markIndex - (here.length - 1) / 2) * 18}px), -50%)`,
                      }}
                    >
                      {mark.key}
                    </span>
                  ))}
                </div>
              );
            })}
          </div>
          <div className="mt-1 flex justify-between text-[10px] uppercase tracking-wide text-muted">
            <span>Unlikely</span>
            <span>Likely</span>
          </div>
        </div>
      </div>
      <ul className="mt-4 space-y-2">
        {marks.map((mark) => (
          <li key={mark.key} className="flex items-start justify-between gap-3 text-sm">
              <span>
                <span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-navy text-[10px] text-white">
                  {mark.key}
                </span>
                {mark.label}
              </span>
              <span className="shrink-0 font-medium">{riskLabel[mark.level]}</span>
          </li>
        ))}
      </ul>
      <ul className="mt-3 space-y-1 text-sm leading-6 text-muted">
        <li>{risk.notes.delivery}</li>
        <li>{risk.notes.cost}</li>
        <li>{risk.notes.resource}</li>
        <li>{risk.notes.scope}</li>
      </ul>
    </div>
  );
}

export function ImpactTiles({ impact }: { impact: ImpactAnalysis }) {
  const tiles = [
    { label: "Scope", value: signedPercent(impact.scopePercent) },
    { label: "Budget", value: signedPercent(impact.costPercent) },
    { label: "Resources", value: signedPercent(impact.resourcePercent) },
    { label: "Timeline", value: signedDays(impact.scheduleDeltaDays) },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {tiles.map((tile) => (
        <div key={tile.label} className="rounded-2xl bg-[#f7f3eb] px-3 py-3">
          <p className="text-xs text-muted">{tile.label}</p>
          <p className="mt-1 font-serif text-2xl text-ink sm:text-3xl">{tile.value}</p>
        </div>
      ))}
    </div>
  );
}

export function RequestMeta({ request }: { request: ChangeRequest }) {
  const rows = [
    ["Type", typeLabel[request.type]],
    ["Requested by", request.requestedBy],
    ["Role", request.requesterRole],
    ["Date", formatDate(request.createdAt)],
    ["Reference", request.reference],
    ["Priority", priorityLabel[request.priority]],
    ["Source", sourceChannelLabel[request.source]],
  ] as const;
  return (
    <dl className="space-y-2">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-baseline justify-between gap-3 text-sm">
          <dt className="text-muted">{label}</dt>
          <dd className="text-right font-medium text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function MoneyLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 text-sm">
      <span className="text-muted">{label}</span>
      <span className="font-medium tabular-nums">{value}</span>
    </div>
  );
}

export function PathChain({ names }: { names: string[] }) {
  if (names.length === 0) return <p className="text-sm text-muted">No tasks on the critical path.</p>;
  return (
    <ol className="flex flex-wrap items-center gap-2">
      {names.map((name, index) => (
        <li key={`${name}-${index}`} className="flex items-center gap-2">
          <span className="rounded-full bg-navy px-2.5 py-1 text-xs text-white">{name}</span>
          {index < names.length - 1 ? <span className="text-muted">then</span> : null}
        </li>
      ))}
    </ol>
  );
}

export function RequestRow({
  request,
  projectName,
}: {
  request: ChangeRequest;
  projectName: string;
}) {
  return (
    <Link
      href={`/requests/${request.id}`}
      className="lift block rounded-card border border-line bg-card p-4 shadow-card"
    >
      <div className="flex flex-wrap items-center gap-2">
        <StatusPill status={request.status} />
        <RecommendationPill kind={request.recommendation.kind} />
        <span className="text-xs text-muted">{request.reference}</span>
      </div>
      <h2 className="mt-3 font-serif text-xl text-ink">{request.title}</h2>
      <p className="mt-1 text-sm text-muted">
        {projectName} · {formatDate(request.createdAt)} · score {request.impact.overallScore}
      </p>
      <p className="mt-3 text-sm leading-6 text-ink">{request.recommendation.summary}</p>
    </Link>
  );
}

export function WordingNote({ source }: { source: ChangeRequest["recommendation"]["source"] }) {
  return (
    <p className="text-xs leading-5 text-muted">
      Numbers come from the critical path model. Wording source: {sourceLabel[source]}.
    </p>
  );
}

export function BudgetNote({
  approved,
  spent,
  contingency,
  cost,
  end,
}: {
  approved: number;
  spent: number;
  contingency: number;
  cost: number;
  end: string;
}) {
  return (
    <p className="mt-4 text-sm leading-6 text-muted">
      Approved budget {formatMoney(approved)}. Spent {formatMoney(spent)}. Contingency {formatMoney(contingency)}. This
      change adds {formatMoney(cost)}. Proposed finish {formatDate(end)}.
    </p>
  );
}
