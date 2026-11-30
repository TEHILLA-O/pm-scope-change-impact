import type { PlanChange, PlanTask, ScheduledTask } from "@/lib/types";

export class PlanError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PlanError";
  }
}

function cloneTasks(tasks: PlanTask[]): PlanTask[] {
  return tasks.map((task) => ({
    ...task,
    predecessors: [...task.predecessors],
  }));
}

export function applyPlanChange(tasks: PlanTask[], change: PlanChange): PlanTask[] {
  const next = cloneTasks(tasks);

  for (const extension of change.taskExtensions ?? []) {
    const task = next.find((item) => item.id === extension.taskId);
    if (!task) {
      throw new PlanError(`Unknown task ${extension.taskId}.`);
    }
    task.durationDays += extension.extraDays;
  }

  for (const added of change.addedTasks ?? []) {
    if (next.some((item) => item.id === added.id)) {
      throw new PlanError(`Task ${added.id} already exists.`);
    }
    next.push({ ...added, predecessors: [...added.predecessors] });
  }

  for (const link of change.relink ?? []) {
    const task = next.find((item) => item.id === link.taskId);
    if (!task) {
      throw new PlanError(`Unknown task ${link.taskId}.`);
    }
    for (const predecessor of link.addPredecessors) {
      if (!task.predecessors.includes(predecessor)) {
        task.predecessors.push(predecessor);
      }
    }
  }

  return next;
}

export function schedulePlan(tasks: PlanTask[]): {
  tasks: ScheduledTask[];
  duration: number;
  criticalPath: string[];
} {
  if (tasks.length === 0) {
    return { tasks: [], duration: 0, criticalPath: [] };
  }

  const byId = new Map<string, PlanTask>();
  for (const task of tasks) {
    if (byId.has(task.id)) {
      throw new PlanError(`Duplicate task ${task.id}.`);
    }
    if (task.durationDays < 0) {
      throw new PlanError(`Task ${task.name} has a negative duration.`);
    }
    byId.set(task.id, task);
  }

  for (const task of tasks) {
    for (const predecessor of task.predecessors) {
      if (!byId.has(predecessor)) {
        throw new PlanError(`Unknown predecessor ${predecessor} on ${task.name}.`);
      }
    }
  }

  const indegree = new Map<string, number>();
  const successors = new Map<string, string[]>();
  for (const task of tasks) {
    indegree.set(task.id, task.predecessors.length);
    successors.set(task.id, []);
  }
  for (const task of tasks) {
    for (const predecessor of task.predecessors) {
      successors.get(predecessor)!.push(task.id);
    }
  }

  const queue = tasks.filter((task) => task.predecessors.length === 0).map((task) => task.id);
  const order: string[] = [];
  while (queue.length > 0) {
    const id = queue.shift()!;
    order.push(id);
    for (const successor of successors.get(id) ?? []) {
      const nextDegree = (indegree.get(successor) ?? 0) - 1;
      indegree.set(successor, nextDegree);
      if (nextDegree === 0) queue.push(successor);
    }
  }

  if (order.length !== tasks.length) {
    throw new PlanError("The plan has a cycle.");
  }

  const es = new Map<string, number>();
  const ef = new Map<string, number>();
  for (const id of order) {
    const task = byId.get(id)!;
    const start = task.predecessors.reduce((max, predecessor) => {
      return Math.max(max, ef.get(predecessor) ?? 0);
    }, 0);
    es.set(id, start);
    ef.set(id, start + task.durationDays);
  }

  const duration = Math.max(...[...ef.values()]);
  const lf = new Map<string, number>();
  const ls = new Map<string, number>();
  for (const id of [...order].reverse()) {
    const task = byId.get(id)!;
    const followers = successors.get(id) ?? [];
    const finish =
      followers.length === 0
        ? duration
        : Math.min(...followers.map((successor) => ls.get(successor) ?? duration));
    lf.set(id, finish);
    ls.set(id, finish - task.durationDays);
  }

  const scheduled: ScheduledTask[] = order.map((id) => {
    const task = byId.get(id)!;
    const slack = (ls.get(id) ?? 0) - (es.get(id) ?? 0);
    return {
      ...task,
      predecessors: [...task.predecessors],
      es: es.get(id) ?? 0,
      ef: ef.get(id) ?? 0,
      ls: ls.get(id) ?? 0,
      lf: lf.get(id) ?? 0,
      slack,
      critical: slack === 0,
    };
  });

  return {
    tasks: scheduled,
    duration,
    criticalPath: scheduled.filter((task) => task.critical).map((task) => task.id),
  };
}

/** Insert a new task so the current finish waits for it. Duration becomes the slip. */
export function insertBeforeFinish(
  tasks: PlanTask[],
  added: Omit<PlanTask, "predecessors"> & { predecessors?: string[] },
): PlanChange {
  const schedule = schedulePlan(tasks);
  const finish = [...schedule.tasks].reverse().find((task) => task.critical);
  if (!finish) {
    return { addedTasks: [{ ...added, predecessors: added.predecessors ?? [] }] };
  }
  return {
    addedTasks: [
      {
        ...added,
        predecessors: added.predecessors ?? [...finish.predecessors],
      },
    ],
    relink: [{ taskId: finish.id, addPredecessors: [added.id] }],
  };
}
