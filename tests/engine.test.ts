import { describe, expect, it } from "vitest";
import { analyzeChange, decideKind } from "@/lib/analyze";
import { applyPlanChange, schedulePlan } from "@/lib/critical-path";
import { hasDash } from "@/lib/format";
import { mapGoogleForm } from "@/lib/forms";
import { people, projects, seedRequests } from "@/lib/seed";
import { SCORE, overallScore, saturate } from "@/lib/scoring";
import { NarrativeSchema } from "@/lib/schemas";
import type { RiskLevel } from "@/lib/types";

const meridian = projects.find((project) => project.id === "meridian")!;
const hero = seedRequests.find((request) => request.id === "cr_1842")!;

function facts(requestId: string) {
  const request = seedRequests.find((item) => item.id === requestId)!;
  const project = projects.find((item) => item.id === request.projectId)!;
  return analyzeChange(project, projects, people, request.effects);
}

describe("critical path", () => {
  it("finds the longer of two parallel branches", () => {
    const plan = schedulePlan(meridian.tasks);
    expect(plan.duration).toBe(70);
    expect(plan.criticalPath).toEqual([
      "mer_discover",
      "mer_system",
      "mer_flows",
      "mer_build",
      "mer_qa",
      "mer_pilot",
    ]);
    const research = plan.tasks.find((task) => task.id === "mer_research")!;
    expect(research.slack).toBe(2);
    expect(research.critical).toBe(false);
  });

  it("keeps slack when a short task grows inside it", () => {
    const next = applyPlanChange(meridian.tasks, {
      taskExtensions: [{ taskId: "mer_research", extraDays: 1 }],
    });
    expect(schedulePlan(next).duration).toBe(70);
  });

  it("slips the project once slack is used up", () => {
    const next = applyPlanChange(meridian.tasks, {
      taskExtensions: [{ taskId: "mer_research", extraDays: 10 }],
    });
    expect(schedulePlan(next).duration).toBe(78);
  });

  it("rejects a cycle", () => {
    expect(() =>
      schedulePlan([
        {
          id: "a",
          name: "A",
          durationDays: 1,
          predecessors: ["b"],
          assigneeId: "idris",
          effortHours: 1,
        },
        {
          id: "b",
          name: "B",
          durationDays: 1,
          predecessors: ["a"],
          assigneeId: "idris",
          effortHours: 1,
        },
      ]),
    ).toThrow(/cycle/);
  });
});

describe("scores", () => {
  it("matches the worked example curve", () => {
    expect(saturate(0.25, SCORE.scopeHalf)).toBe(80);
    expect(saturate(0.18, SCORE.costHalf)).toBe(68);
    expect(saturate(0.2, SCORE.resourceHalf)).toBe(70);
    expect(saturate(15, SCORE.scheduleHalfDays)).toBe(66);
    expect(overallScore({ scope: 80, budget: 68, resources: 70, timeline: 66 })).toBe(72);
  });

  it("stays monotonic and clamped at zero", () => {
    expect(saturate(0, 0.1)).toBe(0);
    expect(saturate(-4, 0.1)).toBe(0);
    expect(saturate(0.1, SCORE.costHalf)).toBeLessThan(saturate(0.2, SCORE.costHalf));
  });
});

describe("hero change", () => {
  const result = facts("cr_1842");

  it("reports the slide shaped impact", () => {
    expect(Math.round(result.impact.scopePercent)).toBe(25);
    expect(Math.round(result.impact.costPercent)).toBe(18);
    expect(Math.round(result.impact.resourcePercent)).toBe(20);
    expect(result.impact.scheduleDeltaDays).toBe(15);
    expect(result.impact.scopeScore).toBe(80);
    expect(result.impact.costScore).toBe(68);
    expect(result.impact.resourceScore).toBe(70);
    expect(result.impact.scheduleScore).toBe(66);
    expect(result.impact.overallScore).toBe(72);
    expect(result.impact.criticalNamesAfter).toContain("Card controls");
    expect(result.impact.criticalNamesAfter).not.toContain("Biometric login");
  });

  it("reads delivery as high and recommends conditions", () => {
    expect(result.risk).toMatchObject({
      delivery: "high",
      cost: "medium",
      resource: "medium",
      scope: "low",
    });
    expect(result.recommendation.kind).toBe("approve_with_conditions");
    expect(result.recommendation.conditions.length).toBeGreaterThan(2);
    expect(result.recommendation.confidence).toBe("high");
  });
});

describe("recommendation rules", () => {
  const risks = (levels: RiskLevel[]) => levels;

  it("defers an empty change", () => {
    expect(
      decideKind({
        costPercent: 0,
        scheduleDays: 0,
        scopePercent: 0,
        peakLoad: 0.4,
        risks: risks(["low", "low", "low", "low"]),
      }),
    ).toBe("defer");
  });

  it("approves a contained change", () => {
    expect(facts("cr_1822").recommendation.kind).toBe("approve");
    expect(facts("cr_1822").impact.scheduleDeltaDays).toBe(0);
  });

  it("rejects a change that breaks two hard limits", () => {
    const oak = facts("cr_1834");
    expect(oak.recommendation.kind).toBe("reject");
    expect(oak.impact.scheduleDeltaDays).toBe(22);
    expect(oak.risk.delivery).toBe("high");
    expect(oak.risk.cost).toBe("high");
  });

  it("defers a severe change with a single high risk", () => {
    const northline = facts("cr_1839");
    expect(northline.recommendation.kind).toBe("defer");
    expect(northline.risk.delivery).toBe("high");
    expect(northline.risk.cost).toBe("medium");
  });

  it("keeps conditions when the change is material but not severe", () => {
    expect(facts("cr_1844").recommendation.kind).toBe("approve_with_conditions");
    expect(facts("cr_1846").recommendation.kind).toBe("approve_with_conditions");
    expect(facts("cr_1848").recommendation.kind).toBe("approve_with_conditions");
    expect(facts("cr_1828").recommendation.kind).toBe("approve_with_conditions");
  });
});

describe("copy", () => {
  it("keeps rule wording free of dashes", () => {
    for (const request of seedRequests) {
      const result = facts(request.id);
      const strings = [
        request.title,
        request.effects.description,
        result.recommendation.summary,
        result.recommendation.clientNote,
        ...result.recommendation.reasons,
        ...result.recommendation.conditions,
        ...Object.values(result.risk.notes),
      ];
      for (const value of strings) {
        expect(hasDash(value), value).toBe(false);
      }
    }
  });
});

describe("google forms adapter", () => {
  it("maps a named project onto a real plan change", () => {
    const draft = mapGoogleForm(
      {
        project: "Meridian Bank",
        title: "Freeze card from the pilot",
        description: "Add a freeze control to the card area already in the pilot.",
        requestedBy: "Helen Cho",
        estimatedCost: "4000",
        extraDays: "4",
        scopeWeight: "5",
        newDeliverable: "Card freeze",
      },
      projects,
      people,
    );
    expect(draft.projectId).toBe("meridian");
    expect(draft.source).toBe("google_forms");
    const result = analyzeChange(
      meridian,
      projects,
      people,
      draft.effects,
    );
    expect(result.impact.scheduleDeltaDays).toBe(4);
    expect(Math.round(result.impact.scopePercent)).toBe(5);
  });

  it("rejects an unknown project", () => {
    expect(() =>
      mapGoogleForm(
        {
          project: "Missing Studio",
          title: "Something new",
          description: "A change for a project we do not run.",
          requestedBy: "Nora Lind",
        },
        projects,
        people,
      ),
    ).toThrow(/No project matches/);
  });
});

describe("narrative schema", () => {
  it("rejects a short model reply", () => {
    expect(NarrativeSchema.safeParse({ summary: "Too short", reasons: ["no"], clientNote: "no" }).success).toBe(
      false,
    );
  });
});
