import "server-only";

import { allows, authConfigured } from "@/lib/auth";
import { getSession } from "@/lib/session";

export async function pageAccess() {
  const session = await getSession();
  return {
    canWrite: Boolean(session && allows(session.role, "write")),
    canRestore: Boolean(session && allows(session.role, "restore")),
    mode: authConfigured() ? ("sign_in" as const) : ("read_only" as const),
    role: session?.role ?? null,
  };
}
