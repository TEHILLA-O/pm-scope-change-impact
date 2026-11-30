import "server-only";

import { cookies } from "next/headers";
import { SESSION_COOKIE, verifyToken, type Session } from "@/lib/auth";

export async function getSession(): Promise<Session | null> {
  const jar = await cookies();
  return verifyToken(jar.get(SESSION_COOKIE)?.value);
}
