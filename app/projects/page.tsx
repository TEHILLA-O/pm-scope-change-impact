import Link from "next/link";
import { PageIntro } from "@/components/visuals";
import { formatDate, formatMoney } from "@/lib/format";
import { getDesk } from "@/lib/store";

export default async function ProjectsPage() {
  const desk = await getDesk();
  const projects = desk.projects();
  const requests = desk.requests();

  return (
    <div>
      <PageIntro
        kicker="Projects"
        title="Eight live baselines"
        lede="Every change is read against one of these plans. Budgets, contingency, and the published finish stay visible."
      />
      <ul className="grid gap-3 sm:grid-cols-2">
        {projects.map((project) => {
          const open = requests.filter((request) => request.projectId === project.id && request.status === "incoming").length;
          const spent = project.budgetApproved === 0 ? 0 : Math.min(100, (project.budgetSpent / project.budgetApproved) * 100);
          return (
            <li key={project.id}>
              <Link href={`/projects/${project.id}`} className="lift block rounded-card border border-line bg-card p-4 shadow-card">
                <p className="text-xs text-muted">
                  {project.code} · {project.phase}
                </p>
                <h2 className="mt-1 font-serif text-2xl">{project.name}</h2>
                <p className="mt-2 text-sm leading-6 text-muted">{project.summary}</p>
                <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#efe8dc]">
                  <div className="h-full rounded-full bg-navy" style={{ width: `${spent}%` }} />
                </div>
                <p className="mt-2 text-sm text-muted">
                  {formatMoney(project.budgetSpent)} of {formatMoney(project.budgetApproved)} · finish {formatDate(project.baselineEnd)}
                </p>
                <p className="mt-1 text-sm">{open === 0 ? "No incoming changes" : `${open} incoming`}</p>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
