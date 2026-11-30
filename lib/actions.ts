"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { analyzeChange } from "@/lib/analyze";
import {
  allows,
  authConfigured,
  cookieOptions,
  matchPassword,
  SESSION_COOKIE,
  signSession,
} from "@/lib/auth";
import { PublicError } from "@/lib/errors";
import { log } from "@/lib/log";
import { rateLimit } from "@/lib/rate-limit";
import { bodyToDraft, ChangeBodySchema, DecideRequestSchema } from "@/lib/schemas";
import { getSession } from "@/lib/session";
import { getDesk } from "@/lib/store";

function refresh() {
  revalidatePath("/", "layout");
}

async function callerIp() {
  const incoming = await headers();
  return incoming.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

async function note(action: string, actor: string, detail: string) {
  try {
    await (await getDesk()).recordSecurity(action, actor, detail);
  } catch (error) {
    log("warn", "security log skipped", { message: error instanceof Error ? error.message : "failed" });
  }
}

function publicMessage(error: unknown, fallback: string) {
  if (error instanceof PublicError) return error.message;
  return fallback;
}

async function requireActor(action: "write" | "restore") {
  const limited = rateLimit(`action:${await callerIp()}`, action === "restore" ? 5 : 20, 60_000);
  if (!limited.ok) return { error: "Too many requests. Wait a minute and try again." as const };
  const session = await getSession();
  if (!session) {
    return {
      error: authConfigured()
        ? ("Sign in to record a change." as const)
        : ("This public demo is read only." as const),
    };
  }
  if (!allows(session.role, action)) {
    return { error: "Only an admin can restore the sample desk." as const };
  }
  return { session };
}

export async function signIn(formData: FormData) {
  const limited = rateLimit(`login:${await callerIp()}`, 8, 15 * 60_000);
  if (!limited.ok) return { ok: false as const, error: "Too many sign in attempts. Wait and try again." };
  if (!authConfigured()) return { ok: false as const, error: "Sign in is not turned on." };
  const password = String(formData.get("password") || "");
  const match = matchPassword(password);
  if (!match) {
    await note("Sign in failed", "Unknown", "A password did not match.");
    return { ok: false as const, error: "That password does not match." };
  }
  const { cookies } = await import("next/headers");
  const jar = await cookies();
  jar.set(SESSION_COOKIE, signSession(match), cookieOptions());
  await note("Signed in", match.name, `${match.role} session started.`);
  redirect("/");
}

export async function signOut() {
  const session = await getSession();
  const { cookies } = await import("next/headers");
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "", { ...cookieOptions(), maxAge: 0 });
  if (session) await note("Signed out", session.name, "Session ended.");
  redirect("/");
}

export async function previewRequest(payload: unknown) {
  const limited = rateLimit(`preview:${await callerIp()}`, 20, 60_000);
  if (!limited.ok) return { ok: false as const, error: "Too many previews. Wait a minute and try again." };
  const parsed = ChangeBodySchema.safeParse(payload);
  if (!parsed.success) return { ok: false as const, error: "Check the form and try again." };
  try {
    const draft = bodyToDraft(parsed.data);
    const desk = await getDesk();
    const project = desk.project(draft.projectId);
    if (!project) return { ok: false as const, error: "That project is not on the desk." };
    const facts = analyzeChange(project, desk.projects(), desk.people(), draft.effects);
    return {
      ok: true as const,
      saved: false as const,
      recommendation: facts.recommendation.kind,
      summary: facts.recommendation.summary,
      overallScore: facts.impact.overallScore,
      scopePercent: facts.impact.scopePercent,
      costPercent: facts.impact.costPercent,
      resourcePercent: facts.impact.resourcePercent,
      scheduleDeltaDays: facts.impact.scheduleDeltaDays,
      conditions: facts.recommendation.conditions,
    };
  } catch (error) {
    return { ok: false as const, error: publicMessage(error, "The desk could not read that change.") };
  }
}

export async function createRequest(payload: unknown) {
  const gate = await requireActor("write");
  if ("error" in gate) return { ok: false as const, error: gate.error };
  const parsed = ChangeBodySchema.safeParse(payload);
  if (!parsed.success) return { ok: false as const, error: "Check the form and try again." };
  try {
    const request = await (await getDesk()).submit(bodyToDraft(parsed.data));
    await note("Change submitted", gate.session.name, request.reference);
    refresh();
    return { ok: true as const, id: request.id };
  } catch (error) {
    return { ok: false as const, error: publicMessage(error, "The desk could not read that change.") };
  }
}

export async function decideRequest(payload: unknown) {
  const gate = await requireActor("write");
  if ("error" in gate) return { ok: false as const, error: gate.error };
  const body = DecideRequestSchema.safeParse(payload);
  if (!body.success) return { ok: false as const, error: "Add a short note before recording the decision." };
  try {
    const result = await (await getDesk()).decide(body.data);
    await note("Decision recorded", gate.session.name, body.data.id);
    refresh();
    return { ok: true as const, notionMocked: result.notionMocked };
  } catch (error) {
    return { ok: false as const, error: publicMessage(error, "The decision could not be recorded.") };
  }
}

export async function releaseDraft(id: string, actor: string) {
  const gate = await requireActor("write");
  if ("error" in gate) return { ok: false as const, error: gate.error };
  if (!id || actor.trim().length < 2) return { ok: false as const, error: "Choose who is releasing the draft." };
  try {
    const draft = await (await getDesk()).releaseDraft(id, actor.trim());
    await note("Draft released", gate.session.name, id);
    refresh();
    return { ok: true as const, mocked: draft.mocked, channel: draft.channel };
  } catch (error) {
    return { ok: false as const, error: publicMessage(error, "The message could not be sent. The draft is still waiting.") };
  }
}

export async function restoreSampleDesk() {
  const gate = await requireActor("restore");
  if ("error" in gate) return { ok: false as const, error: gate.error };
  await (await getDesk()).reset();
  await note("Sample desk restored", gate.session.name, "The sample studio replaced the stored desk.");
  refresh();
  return { ok: true as const };
}
