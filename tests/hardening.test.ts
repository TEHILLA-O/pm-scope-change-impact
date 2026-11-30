import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import { hasDash } from "@/lib/format";
import { corsHeaders, securityHeaders } from "@/lib/headers";
import { rateLimit, resetRateLimits } from "@/lib/rate-limit";

function clientFiles(dir: string): string[] {
  const found: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...clientFiles(full));
    else if (entry.name.endsWith(".tsx") || entry.name.endsWith(".ts")) found.push(full);
  }
  return found;
}

describe("hardening", () => {
  it("limits a caller and then allows a fresh window", () => {
    resetRateLimits();
    expect(rateLimit("tester", 2, 1000).ok).toBe(true);
    expect(rateLimit("tester", 2, 1000).ok).toBe(true);
    expect(rateLimit("tester", 2, 1000).ok).toBe(false);
    resetRateLimits();
    expect(rateLimit("tester", 2, 1000).ok).toBe(true);
  });

  it("locks CORS to the allow list and adds transport security only in production", () => {
    expect(corsHeaders("https://evil.example", ["https://harborpine.example"])).toEqual([]);
    const allowed = corsHeaders("https://harborpine.example", ["https://harborpine.example"]);
    expect(allowed.some(([key, value]) => key === "Access-Control-Allow-Origin" && value === "https://harborpine.example")).toBe(true);
    expect(allowed.some(([, value]) => value === "*")).toBe(false);
    const production = securityHeaders(true).map(([key]) => key);
    const local = securityHeaders(false).map(([key]) => key);
    expect(production).toContain("Strict-Transport-Security");
    expect(local).not.toContain("Strict-Transport-Security");
    expect(production).toContain("Content-Security-Policy");
  });

  it("does not put secrets in client modules", () => {
    const forbidden = /ADMIN_PASSWORD|REVIEWER_PASSWORD|DATABASE_URL|DESK_API_TOKEN|SENTRY_DSN|GEMINI_API_KEY|GROQ_API_KEY|OPENAI_API_KEY|AUTH_SECRET|NEXT_PUBLIC_/;
    const files = [...clientFiles("components"), ...clientFiles("app")].filter((file) =>
      fs.readFileSync(file, "utf8").includes("use client"),
    );
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      expect(fs.readFileSync(file, "utf8")).not.toMatch(forbidden);
    }
  });

  it("keeps the new banners free of dashes", () => {
    const banner = fs.readFileSync("components/shell.tsx", "utf8");
    const copy = [
      "Read only demo. You can look through the sample studio. A new request previews the reading and is not saved.",
      "Sign in to record a decision or send a draft.",
      "Sign out",
    ];
    for (const line of copy) {
      expect(banner).toContain(line);
      expect(hasDash(line)).toBe(false);
    }
  });
});
