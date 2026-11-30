import Link from "next/link";
import { notFound } from "next/navigation";
import { schedulePlan } from "@/lib/critical-path";
import { PageIntro, StatusPill } from "@/components/visuals";
import { formatDate, formatMoney } from "@/lib/format";
import { getDesk } from "@/lib/store";
import { cn } from "@/lib/cn";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const desk = await getDesk();
  const project = desk.project(id);
  if (!project) notFound();
  const plan = schedulePlan(project.tasks);
  const requests = desk.requests({ projectId: project.id });
  const people = desk.people();
  const projects = desk.projects();
  const spent = project.budgetApproved === 0 ? 0 : Math.min(100, (project.budgetSpent / project.budgetApproved) * 100);

  return (
    <div>
      <PageIntro kicker={`${project.code} · ${project.client}`} title={project.name} lede={project.summary} />
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="rounded-card border border-line bg-card p-4 shadow-card lg:col-span-2">
          <h2 className="font-serif text-xl">Budget</h2>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#efe8dc]">
            <div className="h-full rounded-full bg-navy" style={{ width: `${spent}%` }} />
          </div>
          <dl className="mt-3 space-y-1 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Approved</dt>
              <dd>{formatMoney(project.budgetApproved)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Spent</dt>
              <dd>{formatMoney(project.budgetSpent)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Contingency</dt>
              <dd>{formatMoney(project.contingency)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Published finish</dt>
              <dd>{formatDate(project.baselineEnd)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Critical path</dt>
              <dd>{plan.duration} days</dd>
            </div>
          </dl>
        </section>
        <section className="rounded-card border border-line bg-card p-4 shadow-card">
          <h2 className="font-serif text-xl">Team load</h2>
          <ul className="mt-3 space-y-3">
            {project.team.map((member) => {
              const person = people.find((item) => item.id === member.personId);
              if (!person) return null;
              const committed = projects.reduce(
                (sum, item) => sum + (item.team.find((slot) => slot.personId === person.id)?.weeklyHours ?? 0),
                0,
              );
              const load = person.weeklyCapacityHours === 0 ? 0 : committed / person.weeklyCapacityHours;
              return (
                <li key={person.id}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>{person.name}</span>
                    <span className="text-muted">{Math.round(load * 100)} percent</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-[#efe8dc]">
                    <div
                      className={cn("h-full rounded-full", load >= 1 ? "bg-rose" : "bg-teal")}
                      style={{ width: `${Math.min(100, load * 100)}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <section className="mt-4 rounded-card border border-line bg-card p-4 shadow-card">
        <h2 className="font-serif text-xl">Critical path</h2>
        <p className="mt-1 text-sm text-muted">Amber bars have no slack. Other bars can slip without moving the finish.</p>
        <ol className="mt-4 space-y-2">
          {plan.tasks.map((task) => (
            <li key={task.id} className="grid grid-cols-[7.5rem_1fr] items-center gap-3 text-sm sm:grid-cols-[11rem_1fr]">
              <span className={task.critical ? "font-medium" : "text-muted"}>{task.name}</span>
              <div className="relative h-6 rounded-full bg-[#efe8dc]">
                <div
                  className={cn("absolute top-1 h-4 rounded-full", task.critical ? "bg-amber" : "bg-navy/75")}
                  style={{
                    left: `${plan.duration === 0 ? 0 : (task.es / plan.duration) * 100}%`,
                    width: `${plan.duration === 0 ? 0 : Math.max(2, (task.durationDays / plan.duration) * 100)}%`,
                  }}
                />
              </div>
            </li>
          ))}
        </ol>
      </section>

      <h2 className="mb-3 mt-8 font-serif text-2xl">Changes</h2>
      {requests.length === 0 ? (
        <p className="text-sm text-muted">No change requests on this project.</p>
      ) : (
        <ul className="space-y-2">
          {requests.map((request) => (
            <li key={request.id}>
              <Link href={`/requests/${request.id}`} className="lift flex flex-wrap items-center justify-between gap-2 rounded-card border border-line bg-card px-4 py-3 shadow-card">
                <span>
                  <span className="text-xs text-muted">{request.reference}</span>
                  <span className="mt-1 block font-medium">{request.title}</span>
                </span>
                <StatusPill status={request.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
