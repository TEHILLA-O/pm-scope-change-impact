import Link from "next/link";
import { ImpactTiles, PageIntro, RecommendationPill, StatusPill } from "@/components/visuals";
import { formatDate } from "@/lib/format";
import { getDesk } from "@/lib/store";

export default async function DeskPage() {
  const desk = await getDesk();
  const requests = desk.requests();
  const projects = desk.projects();
  const incoming = requests.filter((request) => request.status === "incoming");
  const featured = incoming.slice().sort((a, b) => b.impact.overallScore - a.impact.overallScore)[0] ?? requests[0];
  const average = incoming.length
    ? Math.round(incoming.reduce((sum, request) => sum + request.impact.overallScore, 0) / incoming.length)
    : 0;
  const decisions = desk.audit().filter((entry) => entry.actor !== "Scope desk").length;
  const name = new Map(projects.map((project) => [project.id, project.name]));

  const stats = [
    { label: "Incoming", value: String(incoming.length) },
    { label: "Mean impact", value: incoming.length ? String(average) : "0" },
    { label: "Decisions", value: String(decisions) },
    { label: "Projects", value: String(projects.length) },
  ];

  return (
    <div>
      <PageIntro
        kicker="Harbor Pine"
        title="Scope Change Impact Analysis"
        lede="Read a change against scope, budget, resources, and time before anyone says yes."
        action={
          <Link href="/requests/new" className="press inline-flex h-10 items-center rounded-full bg-navy px-4 text-sm font-medium text-white">
            New request
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((stat, index) => (
          <div
            key={stat.label}
            className="rise rounded-card border border-line bg-card px-4 py-3 shadow-card"
            style={{ animationDelay: `${index * 40}ms` }}
          >
            <p className="text-xs text-muted">{stat.label}</p>
            <p className="mt-1 font-serif text-3xl">{stat.value}</p>
          </div>
        ))}
      </div>

      {featured ? (
        <Link
          href={`/requests/${featured.id}`}
          className="lift mt-4 block rounded-card border border-line bg-card p-4 shadow-card sm:p-5"
        >
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={featured.status} />
            <RecommendationPill kind={featured.recommendation.kind} />
            <span className="text-xs text-muted">{featured.reference}</span>
          </div>
          <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm text-muted">{name.get(featured.projectId)}</p>
              <h2 className="mt-1 font-serif text-3xl leading-tight">{featured.title}</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-muted">{featured.recommendation.summary}</p>
            </div>
            <p className="font-serif text-5xl text-amber">{featured.impact.overallScore}</p>
          </div>
          <div className="mt-5">
            <ImpactTiles impact={featured.impact} />
          </div>
          <p className="mt-4 text-sm text-muted">Open the full reading · {formatDate(featured.createdAt)}</p>
        </Link>
      ) : null}

      <h2 className="mb-3 mt-8 font-serif text-2xl">Queue</h2>
      <ul className="space-y-3">
        {requests.slice(0, 6).map((request) => (
          <li key={request.id}>
            <Link href={`/requests/${request.id}`} className="lift flex flex-col gap-2 rounded-card border border-line bg-card px-4 py-3 shadow-card sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs text-muted">
                  {request.reference} · {name.get(request.projectId)}
                </p>
                <p className="font-medium">{request.title}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill status={request.status} />
                <span className="text-sm tabular-nums text-muted">Impact {request.impact.overallScore}</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>

      <h2 className="mb-3 mt-8 font-serif text-2xl">Studio</h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {projects.map((project) => {
          const open = requests.filter((request) => request.projectId === project.id && request.status === "incoming").length;
          return (
            <li key={project.id}>
              <Link href={`/projects/${project.id}`} className="lift block rounded-card border border-line bg-card p-4 shadow-card">
                <p className="text-xs text-muted">
                  {project.code} · {project.phase}
                </p>
                <p className="mt-1 font-serif text-xl">{project.name}</p>
                <p className="mt-2 text-sm text-muted">
                  {open === 0 ? "No incoming changes" : `${open} incoming`} · finish {formatDate(project.baselineEnd)}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
