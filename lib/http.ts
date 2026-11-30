import "server-only";

import type { ZodType } from "zod";
import { allows, authConfigured, sessionFromRequest, type Session } from "@/lib/auth";
import { PublicError } from "@/lib/errors";
import { FormMapError } from "@/lib/forms";
import { PlanError } from "@/lib/critical-path";
import { log } from "@/lib/log";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { captureException } from "@/lib/sentry";

const MAX_BODY = 65_536;

export function json(data: unknown, status = 200) {
  return Response.json(data, { status });
}

export function fail(message: string, status = 400) {
  return json({ error: message }, status);
}

function safeMessage(error: unknown) {
  if (error instanceof PublicError || error instanceof PlanError || error instanceof FormMapError) return error.message;
  return "The desk could not complete that request.";
}

function safeStatus(error: unknown) {
  if (error instanceof PublicError) return error.status;
  if (error instanceof PlanError || error instanceof FormMapError) return 422;
  return 500;
}

export function safeError(error: unknown) {
  const status = safeStatus(error);
  if (status >= 500) {
    log("error", "request failed", { message: error instanceof Error ? error.message : "error" });
    void captureException(error);
  }
  return fail(safeMessage(error), status);
}

export async function authorizeWrite(request: Request, need: "write" | "restore" = "write"): Promise<Session | "api" | Response> {
  const token = process.env.DESK_API_TOKEN;
  const header = request.headers.get("authorization");
  if (header?.toLowerCase().startsWith("bearer ")) {
    if (token && header === `Bearer ${token}`) {
      if (need === "restore") return fail("This key cannot restore the sample desk.", 403);
      return "api";
    }
    return fail("Unauthorized", 401);
  }

  const session = sessionFromRequest(request);
  if (session && allows(session.role, need)) return session;
  if (!authConfigured() && !token) return fail("This public demo is read only.", 403);
  if (session) return fail("That action needs an admin.", 403);
  return fail("Unauthorized", 401);
}

export function bearerMatches(request: Request) {
  const token = process.env.DESK_API_TOKEN;
  if (!token) return false;
  return request.headers.get("authorization") === `Bearer ${token}`;
}

export async function readJson<T>(request: Request, schema?: ZodType<T>): Promise<T | Response> {
  const length = Number(request.headers.get("content-length") || "0");
  if (Number.isFinite(length) && length > MAX_BODY) return fail("That request is too large.", 413);
  const text = await request.text();
  if (text.length > MAX_BODY) return fail("That request is too large.", 413);
  const type = request.headers.get("content-type") || "";
  if ((text.length > 0 || type) && !type.includes("application/json")) {
    return fail("Send JSON.", 415);
  }
  let body: unknown = {};
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      return fail("The body is not valid JSON.");
    }
  }
  if (!schema) return body as T;
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail("Check the fields and try again.");
  return parsed.data;
}

export function limitRequest(request: Request, bucket: string, limit: number, windowMs = 60_000) {
  const result = rateLimit(`${bucket}:${clientIp(request)}`, limit, windowMs);
  if (result.ok) return null;
  return fail("Too many requests. Wait a minute and try again.", 429);
}

export async function withApi(
  request: Request,
  access: "public" | "write",
  handler: () => Promise<unknown>,
) {
  try {
    const limited = limitRequest(request, access === "write" ? "write" : "read", access === "write" ? 30 : 120);
    if (limited) return limited;
    if (access === "write") {
      const auth = await authorizeWrite(request);
      if (auth instanceof Response) return auth;
    }
    const data = await handler();
    if (data instanceof Response) return data;
    return json(data);
  } catch (error) {
    return safeError(error);
  }
}

export function queryValues(request: Request) {
  const url = new URL(request.url);
  return Object.fromEntries([...url.searchParams.entries()].filter(([, value]) => value !== ""));
}
