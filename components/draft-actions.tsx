"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { releaseDraft } from "@/lib/actions";
import { formatDateTime } from "@/lib/format";
import type { DraftMessage } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";

export function DraftList({
  drafts,
  people,
  canWrite,
  mode,
}: {
  drafts: DraftMessage[];
  people: { id: string; name: string; role: string }[];
  canWrite: boolean;
  mode: "read_only" | "sign_in";
}) {
  const router = useRouter();
  const [actor, setActor] = useState(people.find((person) => person.id === "amira")?.name ?? people[0]?.name ?? "");
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [, start] = useTransition();

  function send(id: string) {
    setError("");
    setPendingId(id);
    start(async () => {
      const result = await releaseDraft(id, actor);
      setPendingId(null);
      if (!result.ok) {
        setError(result.error ?? "The message could not be sent. The draft is still waiting.");
        return;
      }
      toast(
        result.mocked
          ? result.channel === "slack"
            ? "Saved to the demo outbox. Connect Slack to deliver it."
            : "Saved to the demo outbox. Connect Gmail to deliver it."
          : "Message sent.",
      );
      router.refresh();
    });
  }

  if (drafts.length === 0) {
    return <p className="text-sm text-muted">No drafts for this request yet.</p>;
  }

  return (
    <div className="space-y-3">
      <div className="max-w-xs">
        <Select
          label="Who is releasing the draft"
          value={actor}
          onValueChange={setActor}
          placeholder="Choose a person"
          options={people.map((person) => ({ value: person.name, label: person.name }))}
        />
      </div>
      {error ? (
        <p role="alert" className="text-sm text-rose">
          {error}
        </p>
      ) : null}
      <ul className="space-y-3">
        {drafts.map((draft) => (
          <li key={draft.id} className="rounded-2xl border border-line bg-[#f7f3eb] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium">
                {draft.channel === "slack" ? "Slack" : "Email"} · {draft.destinationLabel}
              </p>
              <span className="text-xs text-muted">{draft.status === "sent" ? "Sent" : "Draft"}</span>
            </div>
            <p className="mt-2 text-sm font-medium">{draft.subject}</p>
            <p className="mt-1 text-sm leading-6 text-muted">{draft.body}</p>
            <p className="mt-2 text-xs text-muted">
              {draft.sentAt ? `Released ${formatDateTime(draft.sentAt)}` : `Written ${formatDateTime(draft.createdAt)}`}
              {draft.status === "sent" && draft.mocked ? " · Demo outbox" : ""}
            </p>
            {draft.status === "draft" && canWrite ? (
              <Button
                type="button"
                className="mt-3"
                size="sm"
                disabled={pendingId === draft.id}
                onClick={() => send(draft.id)}
              >
                {pendingId === draft.id ? "Sending" : "Approve send"}
              </Button>
            ) : null}
            {draft.status === "draft" && !canWrite ? (
              <p className="mt-3 text-sm text-muted">
                {mode === "sign_in" ? (
                  <Link href="/login" className="underline decoration-line underline-offset-4">
                    Sign in to send this draft
                  </Link>
                ) : (
                  "Sending is off in the read only demo."
                )}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
