import { log } from "@/lib/log";
import { createMemoryRepo } from "@/lib/storage/memory";
import type { Repo } from "@/lib/storage/sql";

const globalRepo = globalThis as unknown as { __scopeRepo?: Promise<Repo> };

async function openRepo(): Promise<Repo> {
  if (!process.env.DATABASE_URL || process.env.SCOPE_STORE === "memory") {
    return createMemoryRepo();
  }
  const { connectPostgres } = await import("@/lib/storage/postgres");
  return connectPostgres();
}

export async function getRepo(): Promise<Repo> {
  if (!globalRepo.__scopeRepo) {
    globalRepo.__scopeRepo = openRepo().catch((error: unknown) => {
      globalRepo.__scopeRepo = undefined;
      log("error", "storage unavailable", {
        message: error instanceof Error ? error.message : "failed",
      });
      throw error;
    });
  }
  return globalRepo.__scopeRepo;
}

export function storageKind() {
  return process.env.DATABASE_URL && process.env.SCOPE_STORE !== "memory" ? "postgres" : "demo";
}

export function useRepoForTests(repo: Repo) {
  globalRepo.__scopeRepo = Promise.resolve(repo);
}
