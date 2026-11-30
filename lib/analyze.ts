import { applyPlanChange, schedulePlan } from "@/lib/critical-path";
import { addDays, cleanCopy, formatMoney, percentPhrase } from "@/lib/format";
import { SCORE, overallScore, saturate } from "@/lib/scoring";
import type {
  ChangeEffects,
  ImpactAnalysis,
  Person,
  PersonLoad,
  Project,
  Recommendation,
  RecommendationKind,
  RiskAssessment,
  RiskLevel,
} from "@/lib/types";

export type AnalysisFacts = {
  impact: ImpactAnalysis;
  risk: RiskAssessment;
  recommendation: Recommendation;
};

function committedHours(personId: string, projects: Project[]): number {
  return projects.reduce((sum, project) => {
    const slot = project.team.find((member) => member.personId === personId);
    return sum + (slot?.weeklyHours ?? 0);
  }, 0);
}

function levelAtLeast(level: RiskLevel, risks: RiskLevel[]): number {
  return risks.filter((item) => item === level).length;
}

function deliveryRisk(days: number, moved: boolean): RiskLevel {
  if (days <= 0) return "low";
  if (days >= 14 || (moved && days >= 10)) return "high";
  if (days >= 5) return "medium";
  return "low";
}

function costRisk(costPercent: number, gapPercent: number): RiskLevel {
  if (costPercent >= 25 || gapPercent >= 8) return "high";
  if (costPercent >= 8 || gapPercent > 0) return "medium";
  return "low";
}

function resourceRisk(peakLoad: number): RiskLevel {
  if (peakLoad >= 1.2) return "high";
  if (peakLoad >= 1) return "medium";
  return "low";
}

function scopeRisk(scopePercent: number, specified: boolean): RiskLevel {
  if (!specified && scopePercent >= 10) return "high";
  if (!specified && scopePercent > 0) return "medium";
  if (scopePercent >= 40) return "high";
  if (scopePercent >= 30) return "medium";
  return "low";
}

export function decideKind(input: {
  costPercent: number;
  scheduleDays: number;
  scopePercent: number;
  peakLoad: number;
  risks: RiskLevel[];
}): RecommendationKind {
  const silent =
    input.costPercent <= 0 && input.scheduleDays <= 0 && input.scopePercent <= 0;
  if (silent) return "defer";

  const highRisks = levelAtLeast("high", input.risks);
  const mediumRisks = levelAtLeast("medium", input.risks);
  const severe =
    input.costPercent >= 22 ||
    input.scheduleDays >= 20 ||
    input.scopePercent >= 35 ||
    input.peakLoad >= 1.3;

  if (severe && highRisks >= 2) return "reject";
  if (severe && highRisks >= 1) return "defer";
  if (severe) return "approve_with_conditions";

  const material =
    input.costPercent >= 8 ||
    input.scheduleDays >= 5 ||
    input.scopePercent >= 10 ||
    input.peakLoad >= 1 ||
    highRisks >= 1 ||
    mediumRisks >= 2;

  if (material) return "approve_with_conditions";
  return "approve";
}

function buildConditions(impact: ImpactAnalysis): string[] {
  const conditions: string[] = [];
  if (impact.costDelta > 0 && !impact.contingencyCovers) {
    conditions.push(
      `Cover ${formatMoney(impact.costDelta)} with a client change order. Contingency can absorb ${formatMoney(impact.costDelta - impact.contingencyGap)} and leaves a gap of ${formatMoney(impact.contingencyGap)}.`,
    );
  } else if (impact.costDelta > 0) {
    conditions.push(
      `Draw ${formatMoney(impact.costDelta)} from contingency and pause other draws until the next steering meeting.`,
    );
  }
  if (impact.scheduleDeltaDays > 0) {
    conditions.push(
      `Move the published finish by ${impact.scheduleDeltaDays} ${impact.scheduleDeltaDays === 1 ? "day" : "days"} and confirm the new date in writing.`,
    );
  }
  if (impact.peakLoad >= 1) {
    conditions.push(
      `Relieve ${impact.peakPerson} before work starts. A short contract or a shift of other work both qualify.`,
    );
  }
  if (impact.scopePercent >= 10) {
    conditions.push("Lock acceptance notes for every new deliverable before build begins.");
  }
  return conditions;
}

function buildNarrative(
  kind: RecommendationKind,
  impact: ImpactAnalysis,
): Pick<Recommendation, "summary" | "reasons" | "conditions" | "clientNote"> {
  const reasons = [
    `Scope grows by ${percentPhrase(impact.scopePercent)} against the baseline deliverables.`,
    `Cost rises by ${formatMoney(impact.costDelta)}, which is ${percentPhrase(impact.costPercent)} of the approved budget.`,
    impact.scheduleDeltaDays > 0
      ? `The critical path moves from ${impact.baselineDuration} days to ${impact.proposedDuration} days.`
      : `The critical path stays at ${impact.baselineDuration} days.`,
    `Peak load reaches ${Math.round(impact.peakLoad * 100)} percent of capacity for ${impact.peakPerson}.`,
  ];

  const conditions = kind === "approve_with_conditions" ? buildConditions(impact) : [];

  const summary =
    kind === "approve"
      ? "This change fits the baseline. Cost, path, and load all stay inside the room the project already has."
      : kind === "approve_with_conditions"
        ? "This change is worth doing if the conditions below are met before work starts."
        : kind === "defer"
          ? "This change is not ready for a yes. Ask for a smaller slice or more complete facts."
          : "This change breaks the baseline on more than one hard limit. Decline it and ask for a smaller proposal.";

  const clientNote =
    kind === "reject"
      ? `Thank you for the request. It adds ${formatMoney(impact.costDelta)} and ${impact.scheduleDeltaDays} days to a plan that cannot absorb both. Please send a smaller version and we will read it again.`
      : kind === "defer"
        ? `Thank you for the request. We are holding it until the missing facts are filled in. The current reading is an impact score of ${impact.overallScore} out of 100.`
        : `Thank you for the request. We can proceed once the conditions are accepted. The finish moves by ${impact.scheduleDeltaDays} days and the cost delta is ${formatMoney(impact.costDelta)}.`;

  return {
    summary: cleanCopy(summary),
    reasons: reasons.map(cleanCopy),
    conditions: conditions.map(cleanCopy),
    clientNote: cleanCopy(clientNote),
  };
}

function confidenceFor(effects: ChangeEffects, impact: ImpactAnalysis): Recommendation["confidence"] {
  if (
    effects.estimatedCost <= 0 &&
    impact.scheduleDeltaDays <= 0 &&
    impact.scopePercent <= 0
  ) {
    return "low";
  }
  if (effects.description.trim().length >= 80 && effects.estimatedCost > 0) return "high";
  return "medium";
}

export function analyzeChange(
  project: Project,
  projects: Project[],
  people: Person[],
  effects: ChangeEffects,
): AnalysisFacts {
  const baseline = schedulePlan(project.tasks);
  const proposedTasks = applyPlanChange(project.tasks, effects.plan);
  const proposed = schedulePlan(proposedTasks);
  const scheduleDeltaDays = proposed.duration - baseline.duration;

  const baselineWeight = project.deliverables.reduce((sum, item) => sum + item.weight, 0);
  const addedWeight = effects.addedDeliverables.reduce((sum, item) => sum + item.weight, 0);
  const scopePercent = baselineWeight <= 0 ? 0 : (addedWeight / baselineWeight) * 100;

  const costDelta = Math.max(0, effects.estimatedCost);
  const costPercent = project.budgetApproved <= 0 ? 0 : (costDelta / project.budgetApproved) * 100;
  const contingencyGap = Math.max(0, costDelta - project.contingency);
  const contingencyCovers = costDelta <= project.contingency;

  const teamHours = project.team.reduce((sum, member) => sum + member.weeklyHours, 0);
  const extraHours = effects.extraWeeklyHours.reduce((sum, item) => sum + item.hours, 0);
  const resourcePercent = teamHours <= 0 ? 0 : (extraHours / teamHours) * 100;

  const extraByPerson = new Map(effects.extraWeeklyHours.map((item) => [item.personId, item.hours]));
  const loads: PersonLoad[] = people.map((person) => {
    const before = committedHours(person.id, projects);
    const extra = extraByPerson.get(person.id) ?? 0;
    const after = before + extra;
    return {
      personId: person.id,
      name: person.name,
      role: person.role,
      capacity: person.weeklyCapacityHours,
      before,
      after,
      extra,
      loadBefore: person.weeklyCapacityHours <= 0 ? 0 : before / person.weeklyCapacityHours,
      loadAfter: person.weeklyCapacityHours <= 0 ? 0 : after / person.weeklyCapacityHours,
    };
  });

  const touched = loads.filter((person) => person.extra > 0);
  const pool = touched.length > 0 ? touched : loads.filter((person) =>
    project.team.some((member) => member.personId === person.personId),
  );
  const peak = pool.reduce((best, person) => (person.loadAfter > best.loadAfter ? person : best), pool[0]);

  const names = new Map(proposed.tasks.map((task) => [task.id, task.name]));
  const beforeNames = new Map(baseline.tasks.map((task) => [task.id, task.name]));

  const scopeScore = saturate(scopePercent / 100, SCORE.scopeHalf);
  const costScore = saturate(costPercent / 100, SCORE.costHalf);
  const resourceScore = saturate(resourcePercent / 100, SCORE.resourceHalf);
  const scheduleScore = saturate(scheduleDeltaDays, SCORE.scheduleHalfDays);

  const impact: ImpactAnalysis = {
    scopePercent,
    scopeScore,
    costDelta,
    costPercent,
    costScore,
    contingencyCovers,
    contingencyGap,
    resourcePercent,
    resourceScore,
    peakLoad: peak?.loadAfter ?? 0,
    peakPerson: peak?.name ?? "the team",
    people: loads.filter((person) => person.before > 0 || person.extra > 0),
    scheduleDeltaDays,
    scheduleScore,
    baselineDuration: baseline.duration,
    proposedDuration: proposed.duration,
    baselineEnd: project.baselineEnd,
    proposedEnd: addDays(project.baselineEnd, scheduleDeltaDays),
    criticalPathBefore: baseline.criticalPath,
    criticalPathAfter: proposed.criticalPath,
    criticalNamesBefore: baseline.criticalPath.map((id) => beforeNames.get(id) ?? id),
    criticalNamesAfter: proposed.criticalPath.map((id) => names.get(id) ?? id),
    slippedTasks: (effects.plan.taskExtensions ?? [])
      .filter((item) => item.extraDays > 0)
      .map((item) => ({
        id: item.taskId,
        name: names.get(item.taskId) ?? item.taskId,
        extraDays: item.extraDays,
      })),
    addedTaskNames: (effects.plan.addedTasks ?? []).map((task) => task.name),
    overallScore: overallScore({
      scope: scopeScore,
      budget: costScore,
      resources: resourceScore,
      timeline: scheduleScore,
    }),
    scheduleBefore: baseline.tasks,
    scheduleAfter: proposed.tasks,
  };

  const specified =
    effects.description.trim().length >= 40 &&
    (effects.addedDeliverables.length === 0 ||
      effects.addedDeliverables.every((item) => item.name.trim().length > 2));

  const delivery = deliveryRisk(scheduleDeltaDays, scheduleDeltaDays > 0);
  const gapPercent = project.budgetApproved <= 0 ? 0 : (contingencyGap / project.budgetApproved) * 100;
  const cost = costRisk(costPercent, gapPercent);
  const resource = resourceRisk(impact.peakLoad);
  const scope = scopeRisk(scopePercent, specified);

  const risk: RiskAssessment = {
    delivery,
    cost,
    resource,
    scope,
    notes: {
      delivery:
        scheduleDeltaDays <= 0
          ? "The published finish does not move."
          : `The finish moves ${scheduleDeltaDays} days because new work sits on the critical path.`,
      cost: contingencyCovers
        ? "Contingency can absorb the cost delta."
        : "The cost delta is larger than the remaining contingency.",
      resource:
        impact.peakLoad >= 1
          ? `${impact.peakPerson} would work past capacity if the change starts as staffed.`
          : "Everyone named on the change stays inside weekly capacity.",
      scope: specified
        ? "The new deliverables are named, so the slice is readable."
        : "The request does not yet name what would be accepted.",
    },
  };

  const kind = decideKind({
    costPercent,
    scheduleDays: scheduleDeltaDays,
    scopePercent,
    peakLoad: impact.peakLoad,
    risks: [delivery, cost, resource, scope],
  });
  const confidence = confidenceFor(effects, impact);
  const narrative = buildNarrative(kind, impact);

  return {
    impact,
    risk,
    recommendation: {
      kind,
      confidence,
      source: "rules",
      ...narrative,
    },
  };
}
