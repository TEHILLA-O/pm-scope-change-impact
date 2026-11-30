import { insertBeforeFinish } from "@/lib/critical-path";
import { GoogleFormSchema } from "@/lib/schemas";
import type { ChangeDraft, Person, Project, RequestType } from "@/lib/types";

export class FormMapError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FormMapError";
  }
}

function matchName<T extends { name: string; id: string }>(items: T[], query: string): T | undefined {
  const needle = query.trim().toLowerCase();
  return (
    items.find((item) => item.id.toLowerCase() === needle) ??
    items.find((item) => item.name.toLowerCase() === needle) ??
    items.find((item) => item.name.toLowerCase().includes(needle))
  );
}

export function mapGoogleForm(
  payload: unknown,
  projects: Project[],
  people: Person[],
): ChangeDraft {
  const parsed = GoogleFormSchema.safeParse(payload);
  if (!parsed.success) {
    throw new FormMapError("The form payload is missing a project, a title, a description, or a requester.");
  }
  const form = parsed.data;
  const project =
    projects.find((item) => item.id.toLowerCase() === form.project.trim().toLowerCase()) ??
    projects.find((item) => item.code.toLowerCase() === form.project.trim().toLowerCase()) ??
    matchName(projects, form.project);

  if (!project) {
    throw new FormMapError(`No project matches ${form.project}.`);
  }

  const extraDays = Math.round(form.extraDays ?? 0);
  const extensions: { taskId: string; extraDays: number }[] = [];
  const addedTasks = [];
  const relink = [];

  if (extraDays > 0 && form.taskName) {
    const task = matchName(project.tasks, form.taskName);
    if (!task) {
      throw new FormMapError(`No task matches ${form.taskName}.`);
    }
    extensions.push({ taskId: task.id, extraDays });
  } else if (extraDays > 0) {
    const successor = form.blocksTask ? matchName(project.tasks, form.blocksTask) : undefined;
    if (form.blocksTask && !successor) {
      throw new FormMapError(`No task matches ${form.blocksTask}.`);
    }
    const added = {
      id: `form_${Date.now().toString(36)}`,
      name: form.title.trim().slice(0, 60),
      durationDays: extraDays,
      assigneeId: people[0]?.id ?? "unassigned",
      effortHours: extraDays * 4,
    };
    if (successor) {
      addedTasks.push({ ...added, predecessors: [...successor.predecessors] });
      relink.push({ taskId: successor.id, addPredecessors: [added.id] });
    } else {
      const inserted = insertBeforeFinish(project.tasks, added);
      addedTasks.push(...(inserted.addedTasks ?? []));
      relink.push(...(inserted.relink ?? []));
    }
  }

  const addedDeliverables = [];
  const weight = form.scopeWeight ?? 0;
  if (weight > 0) {
    addedDeliverables.push({
      name: (form.newDeliverable ?? form.title).trim(),
      weight,
    });
  }

  const extraWeeklyHours = [];
  if ((form.extraWeeklyHours ?? 0) > 0 && form.person) {
    const person = matchName(people, form.person);
    if (!person) {
      throw new FormMapError(`No person matches ${form.person}.`);
    }
    extraWeeklyHours.push({ personId: person.id, hours: form.extraWeeklyHours ?? 0 });
  }

  const type: RequestType = form.type ?? "mixed";

  return {
    projectId: project.id,
    title: form.title.trim(),
    type,
    requestedBy: form.requestedBy.trim(),
    requesterRole: (form.requesterRole ?? "Requester").trim(),
    priority: form.priority ?? "medium",
    source: "google_forms",
    externalRef: form.responseId,
    effects: {
      description: form.description.trim(),
      estimatedCost: form.estimatedCost ?? 0,
      addedDeliverables,
      plan: {
        taskExtensions: extensions,
        addedTasks,
        relink,
      },
      extraWeeklyHours,
    },
  };
}
