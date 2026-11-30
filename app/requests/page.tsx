import Link from "next/link";
import { PageIntro, RequestRow } from "@/components/visuals";
import { statusLabel } from "@/lib/labels";
import { getDesk } from "@/lib/store";
import type { RequestStatus } from "@/lib/types";
import { cn } from "@/lib/cn";

const filters: { id: string; label: string }[] = [
  { id: "all", label: "All" },
  { id: "incoming", label: statusLabel.incoming },
  { id: "approved", label: statusLabel.approved },
  { id: "approved_with_conditions", label: statusLabel.approved_with_conditions },
  { id: "deferred", label: statusLabel.deferred },
  { id: "rejected", label: statusLabel.rejected },
];

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const allowed: RequestStatus[] = ["incoming", "approved", "approved_with_conditions", "deferred", "rejected"];
  const filter = allowed.find((item) => item === status);
  const desk = await getDesk();
  const requests = desk.requests({ status: filter });
  const names = new Map(desk.projects().map((project) => [project.id, project.name]));

  return (
    <div>
      <PageIntro
        kicker="Change requests"
        title="Everything waiting on a reading"
        lede="Each card is a request that has already been scored against the live project plan."
      />
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {filters.map((item) => {
          const current = (filter ?? "all") === item.id;
          return (
            <Link
              key={item.id}
              href={item.id === "all" ? "/requests" : `/requests?status=${item.id}`}
              aria-current={current ? "page" : undefined}
              className={cn(
                "shrink-0 rounded-full px-3 py-1.5 text-sm",
                current ? "bg-navy text-white" : "border border-line bg-card text-ink",
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
      {requests.length === 0 ? (
        <p className="rounded-card border border-line bg-card p-6 text-sm text-muted">Nothing in this filter.</p>
      ) : (
        <ul className="space-y-3">
          {requests.map((request) => (
            <li key={request.id}>
              <RequestRow request={request} projectName={names.get(request.projectId) ?? request.projectId} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
