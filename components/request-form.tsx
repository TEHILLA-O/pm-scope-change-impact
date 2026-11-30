"use client";

import { useMemo, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { createRequest, previewRequest } from "@/lib/actions";
import { signedDays, signedPercent } from "@/lib/format";
import { recommendationLabel } from "@/lib/labels";
import { schedulePlan } from "@/lib/critical-path";
import type { Priority, RequestType } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";

type FormTask = {
  id: string;
  name: string;
  durationDays: number;
  predecessors: string[];
  assigneeId: string;
  effortHours: number;
};

type FormProject = {
  id: string;
  name: string;
  tasks: FormTask[];
  team: { personId: string }[];
};

type FormPerson = { id: string; name: string; role: string };

const types: { value: RequestType; label: string }[] = [
  { value: "scope", label: "Scope" },
  { value: "budget", label: "Budget" },
  { value: "timeline", label: "Timeline" },
  { value: "resource", label: "Resources" },
  { value: "mixed", label: "Mixed" },
];

const priorities: { value: Priority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm text-muted">{label}</span>
      {children}
    </label>
  );
}

const inputClass = "h-10 w-full rounded-2xl border border-line bg-white px-3 text-sm text-ink";

type Preview = {
  recommendation: "approve" | "approve_with_conditions" | "defer" | "reject";
  summary: string;
  overallScore: number;
  scopePercent: number;
  costPercent: number;
  resourcePercent: number;
  scheduleDeltaDays: number;
  conditions: string[];
};

export function RequestForm({
  projects,
  people,
  mode,
}: {
  projects: FormProject[];
  people: FormPerson[];
  mode: "save" | "preview";
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [projectId, setProjectId] = useState(projects[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<RequestType>("mixed");
  const [priority, setPriority] = useState<Priority>("medium");
  const [requestedBy, setRequestedBy] = useState("");
  const [requesterRole, setRequesterRole] = useState("");
  const [estimatedCost, setEstimatedCost] = useState("");
  const [deliverableName, setDeliverableName] = useState("");
  const [deliverableWeight, setDeliverableWeight] = useState("");
  const [extendTaskId, setExtendTaskId] = useState("none");
  const [extraDays, setExtraDays] = useState("");
  const [newTaskName, setNewTaskName] = useState("");
  const [newTaskDays, setNewTaskDays] = useState("");
  const [blocksTaskId, setBlocksTaskId] = useState("none");
  const [personId, setPersonId] = useState("none");
  const [extraHours, setExtraHours] = useState("");
  const [personTwo, setPersonTwo] = useState("none");
  const [hoursTwo, setHoursTwo] = useState("");

  const project = projects.find((item) => item.id === projectId) ?? projects[0];
  const taskOptions = useMemo(
    () => [{ value: "none", label: "None" }, ...(project?.tasks ?? []).map((task) => ({ value: task.id, label: task.name }))],
    [project],
  );

  function submit() {
    setError("");
    if (!project) {
      setError("Choose a project.");
      return;
    }
    if (title.trim().length < 8) {
      setError("Add a title of at least 8 characters.");
      return;
    }
    if (description.trim().length < 20) {
      setError("Describe the change in at least a short paragraph.");
      return;
    }
    if (requestedBy.trim().length < 2 || requesterRole.trim().length < 2) {
      setError("Name the person who asked, and their role.");
      return;
    }

    const addedTasks = [];
    const relink = [];
    const days = Number(newTaskDays || 0);
    if (newTaskName.trim() && days > 0) {
      const id = `new_${Date.now().toString(36)}`;
      const plan = schedulePlan(project.tasks);
      const finish = [...plan.tasks].reverse().find((task) => task.critical);
      const block = blocksTaskId !== "none" ? blocksTaskId : finish?.id;
      const predecessorSource = project.tasks.find((task) => task.id === block);
      addedTasks.push({
        id,
        name: newTaskName.trim(),
        durationDays: Math.round(days),
        predecessors: predecessorSource ? [...predecessorSource.predecessors] : [],
        assigneeId: personId !== "none" ? personId : project.team[0]?.personId ?? people[0]?.id ?? "unassigned",
        effortHours: Math.round(days) * 4,
      });
      if (block) relink.push({ taskId: block, addPredecessors: [id] });
    }

    const extraWeeklyHours = [
      personId !== "none" && Number(extraHours) > 0 ? { personId, hours: Number(extraHours) } : null,
      personTwo !== "none" && Number(hoursTwo) > 0 ? { personId: personTwo, hours: Number(hoursTwo) } : null,
    ].filter((item): item is { personId: string; hours: number } => Boolean(item));

    const payload = {
      projectId: project.id,
      title: title.trim(),
      description: description.trim(),
      type,
      requestedBy: requestedBy.trim(),
      requesterRole: requesterRole.trim(),
      priority,
      estimatedCost: Number(estimatedCost || 0),
      addedDeliverables:
        deliverableName.trim() && Number(deliverableWeight) > 0
          ? [{ name: deliverableName.trim(), weight: Number(deliverableWeight) }]
          : [],
      taskExtensions:
        extendTaskId !== "none" && Number(extraDays) > 0
          ? [{ taskId: extendTaskId, extraDays: Math.round(Number(extraDays)) }]
          : [],
      addedTasks,
      relink,
      extraWeeklyHours,
      source: "web_form" as const,
    };

    start(async () => {
      if (mode === "preview") {
        const result = await previewRequest(payload);
        if (!result.ok) {
          setError(result.error ?? "Check the form and try again.");
          return;
        }
        setPreview(result);
        return;
      }
      const result = await createRequest(payload);
      if (!result.ok) {
        setError(result.error ?? "The desk could not read that change.");
        return;
      }
      router.push(`/requests/${result.id}`);
      router.refresh();
    });
  }

  if (!project) return <p className="text-sm text-muted">No projects are loaded.</p>;

  return (
    <form
      className="space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <section className="space-y-3">
        <h2 className="font-serif text-2xl">The request</h2>
        <Field label="Project">
          <Select
            label="Project"
            value={projectId}
            placeholder="Choose a project"
            onValueChange={(value) => {
              setProjectId(value);
              setExtendTaskId("none");
              setBlocksTaskId("none");
            }}
            options={projects.map((item) => ({ value: item.id, label: item.name }))}
          />
        </Field>
        <Field label="Title">
          <input className={inputClass} value={title} onChange={(event) => setTitle(event.target.value)} />
        </Field>
        <Field label="What is changing">
          <textarea
            className="min-h-28 w-full rounded-2xl border border-line bg-white px-3 py-2 text-sm leading-6"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Type">
            <Select label="Type" value={type} onValueChange={(value) => setType(value as RequestType)} placeholder="Type" options={types} />
          </Field>
          <Field label="Priority">
            <Select
              label="Priority"
              value={priority}
              onValueChange={(value) => setPriority(value as Priority)}
              placeholder="Priority"
              options={priorities}
            />
          </Field>
          <Field label="Requested by">
            <input className={inputClass} value={requestedBy} onChange={(event) => setRequestedBy(event.target.value)} />
          </Field>
          <Field label="Role">
            <input className={inputClass} value={requesterRole} onChange={(event) => setRequesterRole(event.target.value)} />
          </Field>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl">Cost and scope</h2>
        <Field label="Extra cost in pounds">
          <input
            className={inputClass}
            inputMode="decimal"
            value={estimatedCost}
            onChange={(event) => setEstimatedCost(event.target.value)}
          />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="New deliverable">
            <input className={inputClass} value={deliverableName} onChange={(event) => setDeliverableName(event.target.value)} />
          </Field>
          <Field label="Weight out of 100">
            <input
              className={inputClass}
              inputMode="decimal"
              value={deliverableWeight}
              onChange={(event) => setDeliverableWeight(event.target.value)}
            />
          </Field>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl">Schedule</h2>
        <p className="text-sm leading-6 text-muted">
          Extend a task already on the plan, or insert a new task in front of one that must wait for it. The critical path is recomputed from the seeded plan.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Task to extend">
            <Select label="Task to extend" value={extendTaskId} onValueChange={setExtendTaskId} placeholder="None" options={taskOptions} />
          </Field>
          <Field label="Extra days">
            <input className={inputClass} inputMode="numeric" value={extraDays} onChange={(event) => setExtraDays(event.target.value)} />
          </Field>
          <Field label="New task">
            <input className={inputClass} value={newTaskName} onChange={(event) => setNewTaskName(event.target.value)} />
          </Field>
          <Field label="New task days">
            <input className={inputClass} inputMode="numeric" value={newTaskDays} onChange={(event) => setNewTaskDays(event.target.value)} />
          </Field>
        </div>
        <Field label="This new task blocks">
          <Select
            label="This new task blocks"
            value={blocksTaskId}
            onValueChange={setBlocksTaskId}
            placeholder="The current finish"
            options={[{ value: "none", label: "The current finish" }, ...taskOptions.filter((option) => option.value !== "none")]}
          />
        </Field>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl">People</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Person">
            <Select
              label="Person"
              value={personId}
              onValueChange={setPersonId}
              placeholder="None"
              options={[{ value: "none", label: "None" }, ...people.map((person) => ({ value: person.id, label: `${person.name}, ${person.role}` }))]}
            />
          </Field>
          <Field label="Extra hours each week">
            <input className={inputClass} inputMode="decimal" value={extraHours} onChange={(event) => setExtraHours(event.target.value)} />
          </Field>
          <Field label="Second person">
            <Select
              label="Second person"
              value={personTwo}
              onValueChange={setPersonTwo}
              placeholder="None"
              options={[{ value: "none", label: "None" }, ...people.map((person) => ({ value: person.id, label: person.name }))]}
            />
          </Field>
          <Field label="Extra hours each week">
            <input className={inputClass} inputMode="decimal" value={hoursTwo} onChange={(event) => setHoursTwo(event.target.value)} />
          </Field>
        </div>
      </section>

      {preview ? (
        <section className="rounded-2xl border border-line bg-[#f7f3eb] p-4" aria-live="polite">
          <p className="text-sm text-muted">Preview only. This reading is not saved.</p>
          <p className="mt-2 font-serif text-3xl">{preview.overallScore}</p>
          <p className="mt-1 text-sm font-medium">{recommendationLabel[preview.recommendation]}</p>
          <p className="mt-2 text-sm leading-6">{preview.summary}</p>
          <p className="mt-2 text-sm text-muted">
            Scope {signedPercent(preview.scopePercent)} · Cost {signedPercent(preview.costPercent)} · Load{" "}
            {signedPercent(preview.resourcePercent)} · Timeline {signedDays(preview.scheduleDeltaDays)}
          </p>
        </section>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-rose">
          {error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Reading the change" : mode === "preview" ? "Preview the reading" : "Run impact analysis"}
      </Button>
    </form>
  );
}
