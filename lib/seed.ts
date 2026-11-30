import { analyzeChange } from "@/lib/analyze";
import type {
  AuditEntry,
  ChangeDraft,
  ChangeRequest,
  Database,
  Deliverable,
  DraftMessage,
  Person,
  PlanTask,
  Project,
  RequestStatus,
  SheetRow,
} from "@/lib/types";

export const people: Person[] = [
  { id: "amira", name: "Amira Solano", role: "Delivery lead", weeklyCapacityHours: 32, ratePerHour: 110 },
  { id: "jonah", name: "Jonah Ellis", role: "Product manager", weeklyCapacityHours: 32, ratePerHour: 80 },
  { id: "priya", name: "Priya Raman", role: "Engineering manager", weeklyCapacityHours: 32, ratePerHour: 100 },
  { id: "mateo", name: "Mateo Cruz", role: "Design director", weeklyCapacityHours: 32, ratePerHour: 90 },
  { id: "helen", name: "Helen Cho", role: "Finance partner", weeklyCapacityHours: 24, ratePerHour: 90 },
  { id: "samir", name: "Samir Adeyemi", role: "Client partner", weeklyCapacityHours: 24, ratePerHour: 100 },
  { id: "nora", name: "Nora Lind", role: "Producer", weeklyCapacityHours: 32, ratePerHour: 70 },
  { id: "idris", name: "Idris Okonkwo", role: "Tech lead", weeklyCapacityHours: 32, ratePerHour: 95 },
  { id: "leila", name: "Leila Berg", role: "Engineer", weeklyCapacityHours: 32, ratePerHour: 75 },
  { id: "owen", name: "Owen Marsh", role: "Engineer", weeklyCapacityHours: 32, ratePerHour: 72 },
];

const weights = (items: [string, string, number][]): Deliverable[] =>
  items.map(([id, name, weight]) => ({ id, name, weight }));

function task(
  id: string,
  name: string,
  durationDays: number,
  predecessors: string[],
  assigneeId: string,
  effortHours: number,
): PlanTask {
  return { id, name, durationDays, predecessors, assigneeId, effortHours };
}

export const projects: Project[] = [
  {
    id: "meridian",
    code: "HP 01",
    name: "Meridian Bank",
    client: "Meridian Bank",
    summary: "A mobile pilot for account opening, payments, and a guided first week.",
    phase: "Pilot",
    startDate: "2026-09-07",
    baselineEnd: "2026-12-16",
    budgetApproved: 180000,
    budgetSpent: 118000,
    contingency: 28000,
    team: [
      { personId: "idris", weeklyHours: 28 },
      { personId: "leila", weeklyHours: 16 },
      { personId: "mateo", weeklyHours: 14 },
      { personId: "nora", weeklyHours: 14 },
      { personId: "jonah", weeklyHours: 18 },
      { personId: "amira", weeklyHours: 6 },
      { personId: "helen", weeklyHours: 4 },
    ],
    deliverables: weights([
      ["mer_d1", "Research readout", 15],
      ["mer_d2", "Design system", 20],
      ["mer_d3", "Account flows", 25],
      ["mer_d4", "Payments", 25],
      ["mer_d5", "Pilot", 15],
    ]),
    tasks: [
      task("mer_discover", "Discovery", 10, [], "nora", 40),
      task("mer_research", "Research", 8, ["mer_discover"], "jonah", 32),
      task("mer_system", "Design system", 10, ["mer_discover"], "mateo", 50),
      task("mer_flows", "Account flows", 12, ["mer_research", "mer_system"], "mateo", 48),
      task("mer_build", "Build", 20, ["mer_flows"], "idris", 120),
      task("mer_qa", "Quality pass", 8, ["mer_build"], "leila", 40),
      task("mer_pilot", "Client pilot", 10, ["mer_qa"], "nora", 30),
    ],
  },
  {
    id: "oak",
    code: "HP 02",
    name: "Oak and Ember",
    client: "Oak and Ember",
    summary: "A brand site for a restaurant group, with menus, rooms, and a launch story.",
    phase: "Build",
    startDate: "2026-10-01",
    baselineEnd: "2026-12-04",
    budgetApproved: 96000,
    budgetSpent: 71000,
    contingency: 6000,
    team: [
      { personId: "owen", weeklyHours: 16 },
      { personId: "jonah", weeklyHours: 8 },
      { personId: "helen", weeklyHours: 4 },
    ],
    deliverables: weights([
      ["oak_d1", "Brand story", 30],
      ["oak_d2", "Menu pages", 40],
      ["oak_d3", "Launch", 30],
    ]),
    tasks: [
      task("oak_brief", "Brief", 5, [], "jonah", 20),
      task("oak_brand", "Brand pages", 10, ["oak_brief"], "mateo", 40),
      task("oak_site", "Site build", 15, ["oak_brand"], "owen", 70),
      task("oak_content", "Menu content", 8, ["oak_brand"], "nora", 24),
      task("oak_launch", "Launch", 6, ["oak_site", "oak_content"], "jonah", 18),
    ],
  },
  {
    id: "northline",
    code: "HP 03",
    name: "Northline Transit",
    client: "Northline Transit",
    summary: "Wayfinding for three concourses, from survey through installation.",
    phase: "Design",
    startDate: "2026-08-17",
    baselineEnd: "2027-02-12",
    budgetApproved: 140000,
    budgetSpent: 82000,
    contingency: 30000,
    team: [
      { personId: "nora", weeklyHours: 8 },
      { personId: "samir", weeklyHours: 4 },
    ],
    deliverables: weights([
      ["nl_d1", "Survey", 25],
      ["nl_d2", "Sign family", 45],
      ["nl_d3", "Install pack", 30],
    ]),
    tasks: [
      task("nl_survey", "Survey", 8, [], "nora", 30),
      task("nl_map", "Sign map", 12, ["nl_survey"], "mateo", 40),
      task("nl_signs", "Sign family", 14, ["nl_map"], "mateo", 50),
      task("nl_install", "Install pack", 10, ["nl_signs"], "nora", 28),
    ],
  },
  {
    id: "helio",
    code: "HP 04",
    name: "Helio Health",
    client: "Helio Health",
    summary: "A patient portal for results, messages, and clinic details.",
    phase: "Build",
    startDate: "2026-09-14",
    baselineEnd: "2026-12-11",
    budgetApproved: 80000,
    budgetSpent: 46000,
    contingency: 9000,
    team: [
      { personId: "leila", weeklyHours: 8 },
      { personId: "priya", weeklyHours: 12 },
    ],
    deliverables: weights([
      ["he_d1", "Results", 40],
      ["he_d2", "Messages", 35],
      ["he_d3", "Clinic details", 25],
    ]),
    tasks: [
      task("he_audit", "Content audit", 6, [], "priya", 20),
      task("he_design", "Portal design", 8, ["he_audit"], "mateo", 30),
      task("he_build", "Portal build", 12, ["he_design"], "leila", 60),
      task("he_content", "Clinic copy", 4, ["he_audit"], "jonah", 12),
      task("he_launch", "Portal launch", 6, ["he_build"], "priya", 16),
    ],
  },
  {
    id: "vesper",
    code: "HP 05",
    name: "Vesper Records",
    client: "Vesper Records",
    summary: "A campaign site and artwork system for a spring release.",
    phase: "Build",
    startDate: "2026-10-12",
    baselineEnd: "2026-12-18",
    budgetApproved: 70000,
    budgetSpent: 38000,
    contingency: 12000,
    team: [
      { personId: "mateo", weeklyHours: 8 },
      { personId: "samir", weeklyHours: 6 },
    ],
    deliverables: weights([
      ["ve_d1", "Artwork", 40],
      ["ve_d2", "Campaign site", 40],
      ["ve_d3", "Launch", 20],
    ]),
    tasks: [
      task("ve_brief", "Brief", 4, [], "samir", 12),
      task("ve_art", "Artwork", 8, ["ve_brief"], "mateo", 36),
      task("ve_site", "Campaign site", 10, ["ve_art"], "leila", 40),
      task("ve_launch", "Release launch", 5, ["ve_site"], "samir", 12),
    ],
  },
  {
    id: "civic",
    code: "HP 06",
    name: "Civic Atlas",
    client: "Civic Atlas",
    summary: "An open data portal for a city council, starting with streets and schools.",
    phase: "Build",
    startDate: "2026-07-06",
    baselineEnd: "2027-01-29",
    budgetApproved: 110000,
    budgetSpent: 64000,
    contingency: 14000,
    team: [
      { personId: "nora", weeklyHours: 6 },
      { personId: "priya", weeklyHours: 6 },
    ],
    deliverables: weights([
      ["cv_d1", "Data model", 30],
      ["cv_d2", "Portal", 50],
      ["cv_d3", "Launch", 20],
    ]),
    tasks: [
      task("cv_brief", "Brief", 5, [], "nora", 16),
      task("cv_model", "Data model", 10, ["cv_brief"], "priya", 40),
      task("cv_portal", "Portal", 12, ["cv_model"], "leila", 50),
      task("cv_launch", "Council launch", 6, ["cv_portal"], "nora", 16),
    ],
  },
  {
    id: "kindred",
    code: "HP 07",
    name: "Kindred Housing",
    client: "Kindred Housing",
    summary: "A resident app for repairs, notices, and building news.",
    phase: "Design",
    startDate: "2026-09-01",
    baselineEnd: "2026-12-09",
    budgetApproved: 86000,
    budgetSpent: 54000,
    contingency: 4000,
    team: [
      { personId: "mateo", weeklyHours: 4 },
      { personId: "amira", weeklyHours: 4 },
    ],
    deliverables: weights([
      ["kn_d1", "Resident research", 30],
      ["kn_d2", "Brand", 30],
      ["kn_d3", "App flows", 40],
    ]),
    tasks: [
      task("kn_listen", "Resident sessions", 5, [], "amira", 16),
      task("kn_brand", "Brand", 8, ["kn_listen"], "mateo", 32),
      task("kn_app", "App flows", 14, ["kn_brand"], "mateo", 48),
      task("kn_launch", "Pilot homes", 6, ["kn_app"], "amira", 16),
    ],
  },
  {
    id: "atlas",
    code: "HP 08",
    name: "Atlas Freight",
    client: "Atlas Freight",
    summary: "A tracking desk for dispatch, delays, and customer updates.",
    phase: "Discovery",
    startDate: "2026-10-05",
    baselineEnd: "2027-01-15",
    budgetApproved: 150000,
    budgetSpent: 69000,
    contingency: 20000,
    team: [
      { personId: "owen", weeklyHours: 12 },
      { personId: "priya", weeklyHours: 8 },
    ],
    deliverables: weights([
      ["at_d1", "Dispatch map", 35],
      ["at_d2", "Status API", 40],
      ["at_d3", "Trial", 25],
    ]),
    tasks: [
      task("at_map", "Dispatch map", 6, [], "priya", 24),
      task("at_api", "Status API", 12, ["at_map"], "owen", 60),
      task("at_ui", "Update screens", 10, ["at_map"], "leila", 40),
      task("at_trial", "Trial week", 8, ["at_api", "at_ui"], "priya", 20),
    ],
  },
];

type SeedDecision = {
  at: string;
  actor: string;
  note: string;
  released?: boolean;
};

export type SeedRequest = ChangeDraft & {
  id: string;
  reference: string;
  createdAt: string;
  status: RequestStatus;
  decision?: SeedDecision;
};

export const seedRequests: SeedRequest[] = [
  {
    id: "cr_1842",
    reference: "CR 1842",
    createdAt: "2026-11-24T09:30:00Z",
    status: "incoming",
    projectId: "meridian",
    title: "Card controls and biometric login",
    type: "mixed",
    requestedBy: "Helen Cho",
    requesterRole: "Client sponsor",
    priority: "high",
    source: "web_form",
    effects: {
      description:
        "The client wants biometric login on the existing account flow and a new card controls area covering freeze, limits, and replacements. Acceptance is the two named areas in the pilot build, with no change to payments settlement.",
      estimatedCost: 32400,
      addedDeliverables: [
        { name: "Card controls", weight: 15 },
        { name: "Biometric login", weight: 10 },
      ],
      plan: {
        addedTasks: [
          task("mer_cards", "Card controls", 15, ["mer_flows"], "idris", 60),
          task("mer_bio", "Biometric login", 8, ["mer_flows"], "leila", 40),
        ],
        relink: [{ taskId: "mer_build", addPredecessors: ["mer_cards"] }],
      },
      extraWeeklyHours: [
        { personId: "idris", hours: 10 },
        { personId: "leila", hours: 4 },
        { personId: "mateo", hours: 3 },
        { personId: "jonah", hours: 3 },
      ],
    },
  },
  {
    id: "cr_1834",
    reference: "CR 1834",
    createdAt: "2026-11-12T11:00:00Z",
    status: "rejected",
    projectId: "oak",
    title: "Online ordering for the brand site",
    type: "scope",
    requestedBy: "Jonah Ellis",
    requesterRole: "Product manager",
    priority: "urgent",
    source: "web_form",
    decision: {
      at: "2026-11-13T15:10:00Z",
      actor: "Amira Solano",
      note: "Declined. The launch date and the remaining contingency cannot carry a full ordering system. Asked the client for a later phase.",
      released: true,
    },
    effects: {
      description:
        "Add a full online ordering flow to the brand site before launch, including menus, baskets, payment, and kitchen tickets. The client named those four areas as acceptance.",
      estimatedCost: 26880,
      addedDeliverables: [{ name: "Online ordering", weight: 40 }],
      plan: {
        addedTasks: [task("oak_order", "Online ordering", 22, ["oak_brand"], "owen", 90)],
        relink: [{ taskId: "oak_site", addPredecessors: ["oak_order"] }],
      },
      extraWeeklyHours: [{ personId: "owen", hours: 14 }],
    },
  },
  {
    id: "cr_1839",
    reference: "CR 1839",
    createdAt: "2026-11-18T08:40:00Z",
    status: "deferred",
    projectId: "northline",
    title: "Line film for the concourse",
    type: "budget",
    requestedBy: "Samir Adeyemi",
    requesterRole: "Client partner",
    priority: "medium",
    source: "web_form",
    decision: {
      at: "2026-11-19T10:05:00Z",
      actor: "Helen Cho",
      note: "Deferred until finance recuts the quote. The path can move twelve days, but the fee is too large for a yes today.",
      released: true,
    },
    effects: {
      description:
        "Commission a short line film of the concourse signs for the council board. The script, the two locations, and the cut length are named. The fee quote is firm.",
      estimatedCost: 33600,
      addedDeliverables: [{ name: "Line film", weight: 8 }],
      plan: {
        addedTasks: [task("nl_film", "Line film", 12, ["nl_map"], "nora", 30)],
        relink: [{ taskId: "nl_signs", addPredecessors: ["nl_film"] }],
      },
      extraWeeklyHours: [{ personId: "nora", hours: 2 }],
    },
  },
  {
    id: "cr_1822",
    reference: "CR 1822",
    createdAt: "2026-11-04T13:20:00Z",
    status: "approved",
    projectId: "helio",
    title: "Clinic name on three screens",
    type: "scope",
    requestedBy: "Priya Raman",
    requesterRole: "Engineering manager",
    priority: "low",
    source: "web_form",
    decision: {
      at: "2026-11-04T16:45:00Z",
      actor: "Amira Solano",
      note: "Approved. The copy change sits in slack and inside contingency.",
      released: true,
    },
    effects: {
      description:
        "Show the clinic name on the results header, the message thread, and the appointment card. No new screens and no change to clinical data.",
      estimatedCost: 1200,
      addedDeliverables: [{ name: "Clinic name labels", weight: 3 }],
      plan: {
        taskExtensions: [{ taskId: "he_content", extraDays: 1 }],
      },
      extraWeeklyHours: [],
    },
  },
  {
    id: "cr_1844",
    reference: "CR 1844",
    createdAt: "2026-11-26T10:15:00Z",
    status: "incoming",
    projectId: "vesper",
    title: "Extra social cutdowns",
    type: "scope",
    requestedBy: "Samir Adeyemi",
    requesterRole: "Client partner",
    priority: "medium",
    source: "web_form",
    effects: {
      description:
        "The label wants six extra social cutdowns from the campaign film, with captions for silent autoplay. Acceptance is the six named sizes delivered with the site.",
      estimatedCost: 7700,
      addedDeliverables: [{ name: "Social cutdowns", weight: 12 }],
      plan: {
        addedTasks: [task("ve_cuts", "Social cutdowns", 6, ["ve_art"], "mateo", 24)],
        relink: [{ taskId: "ve_site", addPredecessors: ["ve_cuts"] }],
      },
      extraWeeklyHours: [{ personId: "mateo", hours: 8 }],
    },
  },
  {
    id: "cr_1828",
    reference: "CR 1828",
    createdAt: "2026-11-08T09:00:00Z",
    status: "approved_with_conditions",
    projectId: "civic",
    title: "Schools dataset",
    type: "scope",
    requestedBy: "Nora Lind",
    requesterRole: "Producer",
    priority: "medium",
    source: "seed",
    decision: {
      at: "2026-11-09T12:30:00Z",
      actor: "Amira Solano",
      note: "Approved with conditions. The council confirmed the date move and the acceptance notes for the schools layer.",
      released: true,
    },
    effects: {
      description:
        "Add a schools dataset to the portal before the council launch. Fields, the update owner, and the public definition are already named.",
      estimatedCost: 9900,
      addedDeliverables: [{ name: "Schools dataset", weight: 11 }],
      plan: {
        addedTasks: [task("cv_schools", "Schools dataset", 5, ["cv_model"], "priya", 24)],
        relink: [{ taskId: "cv_portal", addPredecessors: ["cv_schools"] }],
      },
      extraWeeklyHours: [{ personId: "priya", hours: 3 }],
    },
  },
  {
    id: "cr_1836",
    reference: "CR 1836",
    createdAt: "2026-11-15T14:10:00Z",
    status: "rejected",
    projectId: "kindred",
    title: "New brand color and a resident gallery",
    type: "mixed",
    requestedBy: "Mateo Cruz",
    requesterRole: "Design director",
    priority: "high",
    source: "web_form",
    decision: {
      at: "2026-11-16T09:20:00Z",
      actor: "Helen Cho",
      note: "Rejected. A new color system plus a gallery misses the pilot homes date and the contingency.",
      released: true,
    },
    effects: {
      description:
        "Replace the brand color across the resident app and add a photo gallery for building news. Acceptance would be the new color on every screen plus the gallery.",
      estimatedCost: 22360,
      addedDeliverables: [{ name: "Resident gallery", weight: 36 }],
      plan: {
        addedTasks: [task("kn_gallery", "Resident gallery", 21, ["kn_brand"], "mateo", 70)],
        relink: [{ taskId: "kn_app", addPredecessors: ["kn_gallery"] }],
      },
      extraWeeklyHours: [{ personId: "mateo", hours: 16 }],
    },
  },
  {
    id: "cr_1846",
    reference: "CR 1846",
    createdAt: "2026-11-27T16:05:00Z",
    status: "incoming",
    projectId: "atlas",
    title: "Spanish language tracking",
    type: "scope",
    requestedBy: "Priya Raman",
    requesterRole: "Engineering manager",
    priority: "high",
    source: "web_form",
    effects: {
      description:
        "Offer the tracking screens and the delay notices in Spanish for the trial week. The glossary and the screen list are attached in the description the client signed.",
      estimatedCost: 15000,
      addedDeliverables: [{ name: "Spanish tracking", weight: 14 }],
      plan: {
        addedTasks: [task("at_es", "Spanish tracking", 7, ["at_map"], "owen", 36)],
        relink: [{ taskId: "at_api", addPredecessors: ["at_es"] }],
      },
      extraWeeklyHours: [{ personId: "owen", hours: 6 }],
    },
  },
  {
    id: "cr_1831",
    reference: "CR 1831",
    createdAt: "2026-11-10T11:40:00Z",
    status: "rejected",
    projectId: "vesper",
    title: "Vinyl mockups for the press kit",
    type: "scope",
    requestedBy: "Mateo Cruz",
    requesterRole: "Design director",
    priority: "low",
    source: "web_form",
    decision: {
      at: "2026-11-11T17:00:00Z",
      actor: "Samir Adeyemi",
      note: "Rejected against the desk reading. The label pulled the extra budget after the analysis, so the conditional yes no longer has a payer.",
      released: true,
    },
    effects: {
      description:
        "Add three vinyl mockups to the press kit. The angles and the print size are named. The work is small but it was not in the release baseline.",
      estimatedCost: 6300,
      addedDeliverables: [{ name: "Vinyl mockups", weight: 11 }],
      plan: {
        taskExtensions: [{ taskId: "ve_launch", extraDays: 5 }],
      },
      extraWeeklyHours: [],
    },
  },
  {
    id: "cr_1848",
    reference: "CR 1848",
    createdAt: "2026-11-28T08:55:00Z",
    status: "incoming",
    projectId: "helio",
    title: "After hours notice for clinics",
    type: "timeline",
    requestedBy: "Clinic operations",
    requesterRole: "Operations lead",
    priority: "medium",
    source: "google_forms",
    externalRef: "form_response_4481",
    effects: {
      description:
        "A Google Form from clinic operations asks for an after hours notice on the portal home, the message empty state, and the results footer. The three lines of copy are included.",
      estimatedCost: 7200,
      addedDeliverables: [{ name: "After hours notice", weight: 10 }],
      plan: {
        addedTasks: [task("he_hours", "After hours notice", 5, ["he_build"], "leila", 20)],
        relink: [{ taskId: "he_launch", addPredecessors: ["he_hours"] }],
      },
      extraWeeklyHours: [{ personId: "priya", hours: 4 }],
    },
  },
];

function statusAction(status: RequestStatus): string {
  if (status === "approved") return "Approved";
  if (status === "approved_with_conditions") return "Approved with conditions";
  if (status === "deferred") return "Deferred";
  if (status === "rejected") return "Rejected";
  return "Analysis completed";
}

export function buildDatabase(): Database {
  const requests: ChangeRequest[] = seedRequests.map((seed) => {
    const project = projects.find((item) => item.id === seed.projectId);
    if (!project) {
      throw new Error(`Missing project ${seed.projectId}`);
    }
    const facts = analyzeChange(project, projects, people, seed.effects);
    return {
      id: seed.id,
      reference: seed.reference,
      createdAt: seed.createdAt,
      status: seed.status,
      projectId: seed.projectId,
      title: seed.title,
      type: seed.type,
      requestedBy: seed.requestedBy,
      requesterRole: seed.requesterRole,
      priority: seed.priority,
      source: seed.source,
      externalRef: seed.externalRef,
      effects: seed.effects,
      ...facts,
    };
  });

  const audit: AuditEntry[] = [];
  const drafts: DraftMessage[] = [];
  const sheets: SheetRow[] = [];

  for (const request of requests) {
    const seed = seedRequests.find((item) => item.id === request.id);
    const project = projects.find((item) => item.id === request.projectId)!;
    audit.push({
      id: `audit_${request.id}_analysis`,
      requestId: request.id,
      at: request.createdAt,
      actor: "Scope desk",
      action: "Analysis completed",
      note: request.recommendation.summary,
      fromStatus: null,
      toStatus: "incoming",
      notionPageId: null,
      notionMocked: true,
    });

    drafts.push(
      {
        id: `draft_${request.id}_slack`,
        requestId: request.id,
        channel: "slack",
        destinationLabel: `${project.name} delivery`,
        destinationId: project.id,
        subject: `Decision needed for ${request.reference}`,
        body: `${request.reference} on ${project.name}. ${request.recommendation.clientNote}`,
        status: seed?.decision?.released ? "sent" : "draft",
        createdAt: request.createdAt,
        sentAt: seed?.decision?.released ? seed.decision.at : null,
        mocked: true,
      },
      {
        id: `draft_${request.id}_email`,
        requestId: request.id,
        channel: "email",
        destinationLabel: request.requestedBy,
        destinationId: "studio@harborpine.example",
        subject: `${request.reference} ${request.title}`,
        body: request.recommendation.clientNote,
        status: seed?.decision?.released ? "sent" : "draft",
        createdAt: request.createdAt,
        sentAt: seed?.decision?.released ? seed.decision.at : null,
        mocked: true,
      },
    );

    if (seed?.decision) {
      const pageId = `notion_demo_${request.id}`;
      audit.push({
        id: `audit_${request.id}_decision`,
        requestId: request.id,
        at: seed.decision.at,
        actor: seed.decision.actor,
        action: statusAction(request.status),
        note: seed.decision.note,
        fromStatus: "incoming",
        toStatus: request.status,
        notionPageId: pageId,
        notionMocked: true,
      });
      sheets.push({
        id: `sheet_${request.id}`,
        at: seed.decision.at,
        reference: request.reference,
        project: project.name,
        decision: statusAction(request.status),
        actor: seed.decision.actor,
        mocked: true,
      });
    }
  }

  const notion = audit
    .filter((entry) => entry.notionPageId)
    .map((entry) => {
      const request = requests.find((item) => item.id === entry.requestId)!;
      return {
        id: entry.notionPageId!,
        at: entry.at,
        title: `${request.reference} ${request.title}`,
        body: entry.note,
        mocked: true,
        url: null,
      };
    });

  return {
    version: 1,
    people,
    projects,
    requests,
    audit,
    drafts,
    sheets,
    notion,
    security: [],
  };
}
