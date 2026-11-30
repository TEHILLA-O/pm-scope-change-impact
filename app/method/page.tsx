import Link from "next/link";
import { PageIntro } from "@/components/visuals";
import { formatMoney, signedDays, signedPercent } from "@/lib/format";
import { recommendationLabel } from "@/lib/labels";
import { getDesk } from "@/lib/store";

export default async function MethodPage() {
  const desk = await getDesk();
  const request = desk.request("cr_1842");
  const project = request ? desk.project(request.projectId) : null;

  return (
    <div className="max-w-3xl">
      <PageIntro
        kicker="Method"
        title="How a change is read"
        lede="The numbers are a transparent model. A language model may rewrite the note. It does not get to change the figures or the decision."
      />
      <ol className="space-y-3 text-sm leading-6">
        {[
          ["Change request", "A web form or a Google Forms payload names the project, the cost, the new deliverables, the plan edit, and the people who would absorb the hours."],
          ["Impact analysis", "Cost is the stated amount against the approved budget. Scope is new deliverable weight against the baseline weight. Schedule is a finish to start critical path on the seeded task plan. Resource load is extra weekly hours against each person's current commitment."],
          ["Risk assessment", "Delivery, cost, resources, and scope are each low, medium, or high. A large but clearly named slice can still be low scope risk."],
          ["Recommendation", "Rules choose approve, approve with conditions, defer, or reject. Conditions are generated from the gaps: contingency, the date, overloaded people, and unnamed acceptance."],
          ["Approval", "A person records the decision with a note. The audit log stores it. Notion receives a page when a token is set, otherwise the sample log keeps it. Slack and email are drafts until someone approves the send."],
        ].map(([title, body], index) => (
          <li key={title} className="rounded-card border border-line bg-card p-4 shadow-card">
            <p className="text-xs text-muted">Step {index + 1}</p>
            <h2 className="font-serif text-xl">{title}</h2>
            <p className="mt-2 text-muted">{body}</p>
          </li>
        ))}
      </ol>

      <section className="mt-8 rounded-card border border-line bg-card p-5 shadow-card">
        <h2 className="font-serif text-2xl">The score</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Each figure is mapped with a saturating curve. Half of the climb happens early, then the score levels off, so a modest change still registers and a huge one does not run off the dial. Scope reaches 50 at 6.25 percent. Budget reaches 50 at 8.5 percent. Resources reach 50 at 8.6 percent. Timeline reaches 50 at 7.7 days. The overall score weights scope 30, budget 25, resources 20, and timeline 25.
        </p>
      </section>

      {request && project ? (
        <section className="mt-4 rounded-card border border-line bg-card p-5 shadow-card">
          <h2 className="font-serif text-2xl">Worked example</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            {project.name} is in pilot when {request.requestedBy} asks for {request.title}. The critical path grows from {request.impact.baselineDuration} days to {request.impact.proposedDuration} days because card controls must finish before build. Biometric login is added beside that path and does not move the date. Scope {signedPercent(request.impact.scopePercent)}, budget {signedPercent(request.impact.costPercent)} ({formatMoney(request.impact.costDelta)}), resources {signedPercent(request.impact.resourcePercent)}, timeline {signedDays(request.impact.scheduleDeltaDays)}. The impact score is {request.impact.overallScore}. Delivery risk is {request.risk.delivery}. Cost risk is {request.risk.cost}. Resource risk is {request.risk.resource}. Scope risk is {request.risk.scope}. The desk says {recommendationLabel[request.recommendation.kind]}.
          </p>
          <Link href={`/requests/${request.id}`} className="mt-4 inline-flex text-sm underline decoration-line underline-offset-4">
            Open {request.reference}
          </Link>
        </section>
      ) : null}

      <section className="mt-4 rounded-card border border-line bg-card p-5 shadow-card">
        <h2 className="font-serif text-2xl">The decision rules</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-muted">
          <li>If cost, schedule, and scope are all zero, defer.</li>
          <li>If cost is at least 22 percent, or the path slips at least 20 days, or scope is at least 35 percent, or peak load is at least 1.3, and two or more risks are high, reject.</li>
          <li>That same severe change with one high risk is deferred.</li>
          <li>A severe change with no high risk is approved with conditions.</li>
          <li>Otherwise a material change (8 percent cost, 5 days, 10 percent scope, full load, any high risk, or two medium risks) is approved with conditions.</li>
          <li>Everything smaller is approved.</li>
        </ul>
      </section>
    </div>
  );
}
