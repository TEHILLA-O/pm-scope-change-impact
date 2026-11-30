"use server";

import { revalidatePath } from "next/cache";
import { bodyToDraft, ChangeBodySchema, DecideRequestSchema } from "@/lib/schemas";
import { getDesk } from "@/lib/store";

function refresh() {
  revalidatePath("/", "layout");
}

export async function createRequest(payload: unknown) {
  const parsed = ChangeBodySchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false as const, error: "Check the form and try again." };
  }
  try {
    const request = await getDesk().submit(bodyToDraft(parsed.data));
    refresh();
    return { ok: true as const, id: request.id };
  } catch (error) {
    const message = error instanceof Error ? error.message : "The desk could not read that change.";
    return { ok: false as const, error: message };
  }
}

export async function decideRequest(payload: unknown) {
  const body = DecideRequestSchema.safeParse(payload);
  if (!body.success) {
    return { ok: false as const, error: "Add a short note before recording the decision." };
  }
  try {
    const result = await getDesk().decide(body.data);
    refresh();
    return { ok: true as const, notionMocked: result.notionMocked };
  } catch (error) {
    const message = error instanceof Error ? error.message : "The decision could not be recorded.";
    return { ok: false as const, error: message };
  }
}

export async function releaseDraft(id: string, actor: string) {
  if (!id || actor.trim().length < 2) {
    return { ok: false as const, error: "Choose who is releasing the draft." };
  }
  try {
    const draft = await getDesk().releaseDraft(id, actor.trim());
    refresh();
    return { ok: true as const, mocked: draft.mocked, channel: draft.channel };
  } catch {
    return { ok: false as const, error: "The message could not be sent. The draft is still waiting." };
  }
}

export async function restoreSampleDesk() {
  getDesk().reset();
  refresh();
  return { ok: true as const };
}
