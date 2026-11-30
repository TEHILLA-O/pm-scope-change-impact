import { createHash, createHmac, timingSafeEqual } from "crypto";

export const SESSION_COOKIE = "scope_session";
const TWELVE_HOURS = 12 * 60 * 60 * 1000;

export type Role = "admin" | "reviewer";

export type Session = {
  role: Role;
  name: string;
  exp: number;
};

export function authConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD);
}

export function allows(role: Role, action: "write" | "restore" | "security") {
  if (role === "admin") return true;
  return action === "write";
}

export function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: TWELVE_HOURS / 1000,
  };
}

function signingKey() {
  return process.env.AUTH_SECRET || process.env.ADMIN_PASSWORD || "";
}

function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

function safeEqual(left: string, right: string) {
  return timingSafeEqual(digest(left), digest(right));
}

export function matchPassword(input: string): Pick<Session, "role" | "name"> | null {
  const admin = process.env.ADMIN_PASSWORD;
  if (!admin) return null;
  if (safeEqual(input, admin)) return { role: "admin", name: "Admin" };
  const reviewer = process.env.REVIEWER_PASSWORD;
  if (reviewer && safeEqual(input, reviewer)) return { role: "reviewer", name: "Reviewer" };
  return null;
}

export function signSession(session: Pick<Session, "role" | "name">, exp = Date.now() + TWELVE_HOURS) {
  const payload = Buffer.from(JSON.stringify({ ...session, exp })).toString("base64url");
  const mac = createHmac("sha256", signingKey()).update(payload).digest("base64url");
  return `${payload}.${mac}`;
}

export function verifyToken(token: string | undefined | null): Session | null {
  if (!token || !signingKey()) return null;
  const [payload, mac] = token.split(".");
  if (!payload || !mac) return null;
  const expected = createHmac("sha256", signingKey()).update(payload).digest("base64url");
  const left = Buffer.from(mac);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Session;
    if (data.role !== "admin" && data.role !== "reviewer") return null;
    if (typeof data.exp !== "number" || data.exp < Date.now()) return null;
    if (data.name !== "Admin" && data.name !== "Reviewer") return null;
    return data;
  } catch {
    return null;
  }
}

export function sessionFromRequest(request: Request): Session | null {
  const header = request.headers.get("cookie") || "";
  const pair = header
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  if (!pair) return null;
  return verifyToken(decodeURIComponent(pair.slice(SESSION_COOKIE.length + 1)));
}
