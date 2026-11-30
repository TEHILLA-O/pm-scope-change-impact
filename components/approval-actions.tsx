"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { decideRequest } from "@/lib/actions";
import { recommendationLabel } from "@/lib/labels";
import type { RecommendationKind } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Select } from "@/components/ui/select";

const order: RecommendationKind[] = ["reject", "defer", "approve", "approve_with_conditions"];

function variantFor(kind: RecommendationKind): "rose" | "quiet" | "teal" | "amber" {
  if (kind === "reject") return "rose";
  if (kind === "defer") return "quiet";
  if (kind === "approve") return "teal";
  return "amber";
}

export function ApprovalActions({
  requestId,
  recommendation,
  people,
  canWrite,
  mode,
}: {
  requestId: string;
  recommendation: RecommendationKind;
  people: { id: string; name: string; role: string }[];
  canWrite: boolean;
  mode: "read_only" | "sign_in";
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [decision, setDecision] = useState<RecommendationKind>(recommendation);
  const [actor, setActor] = useState(people.find((person) => person.id === "amira")?.name ?? people[0]?.name ?? "");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function choose(kind: RecommendationKind) {
    setDecision(kind);
    setError("");
    setOpen(true);
  }

  function submit() {
    setError("");
    start(async () => {
      const result = await decideRequest({ id: requestId, decision, actor, note });
      if (!result.ok) {
        setError(result.error ?? "The decision could not be recorded.");
        return;
      }
      setOpen(false);
      setNote("");
      toast(
        result.notionMocked
          ? "Decision recorded. Notion is in demo mode, so the page lives in the sample log."
          : "Decision recorded in Notion and in the studio log.",
      );
      router.refresh();
    });
  }

  const others = order.filter((kind) => kind !== recommendation);

  if (!canWrite) {
    return (
      <p className="max-w-sm text-sm leading-6 text-muted">
        {mode === "sign_in" ? (
          <>
            Sign in to record a decision.{" "}
            <Link href="/login" className="underline decoration-line underline-offset-4">
              Sign in
            </Link>
          </>
        ) : (
          "This public demo is read only. The sample decisions stay as they are."
        )}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
      {others.map((kind) => (
        <Button key={kind} type="button" variant="quiet" onClick={() => choose(kind)}>
          {kind === "approve" && recommendation === "approve_with_conditions" ? "Approve outright" : recommendationLabel[kind]}
        </Button>
      ))}
      <Button type="button" variant={variantFor(recommendation)} onClick={() => choose(recommendation)}>
        {recommendationLabel[recommendation]}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          title="Record this decision"
          description={
            decision === recommendation
              ? "This matches the desk reading. The note is stored in the audit log."
              : "This differs from the desk recommendation. Say why in the note."
          }
        >
          <div className="mt-4 space-y-3">
            <p className="text-sm font-medium">{recommendationLabel[decision]}</p>
            <label className="block text-sm text-muted" htmlFor="actor">
              Your name
            </label>
            <Select
              label="Your name"
              value={actor}
              onValueChange={setActor}
              placeholder="Choose a person"
              options={people.map((person) => ({
                value: person.name,
                label: `${person.name}, ${person.role}`,
              }))}
            />
            <label className="block text-sm text-muted" htmlFor="note">
              Note
            </label>
            <textarea
              id="note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={4}
              className="w-full rounded-2xl border border-line bg-white px-3 py-2 text-sm leading-6 text-ink"
              placeholder="Why this decision, in a sentence or two."
            />
            {error ? (
              <p role="alert" className="text-sm text-rose">
                {error}
              </p>
            ) : null}
            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="quiet" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="button" onClick={submit} disabled={pending}>
                {pending ? "Saving" : "Record decision"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
