import { afterEach, describe, expect, it } from "vitest";
import { allows, matchPassword, signSession, verifyToken } from "@/lib/auth";

const original = {
  admin: process.env.ADMIN_PASSWORD,
  reviewer: process.env.REVIEWER_PASSWORD,
  secret: process.env.AUTH_SECRET,
};

afterEach(() => {
  process.env.ADMIN_PASSWORD = original.admin;
  process.env.REVIEWER_PASSWORD = original.reviewer;
  process.env.AUTH_SECRET = original.secret;
});

describe("signed sessions", () => {
  it("accepts the admin password and rejects a wrong one", () => {
    process.env.ADMIN_PASSWORD = "harbor pine";
    process.env.REVIEWER_PASSWORD = "reading room";
    process.env.AUTH_SECRET = "test secret";
    expect(matchPassword("harbor pine")?.role).toBe("admin");
    expect(matchPassword("reading room")?.role).toBe("reviewer");
    expect(matchPassword("nope")).toBeNull();
  });

  it("rejects a tampered or expired cookie", () => {
    process.env.ADMIN_PASSWORD = "harbor pine";
    process.env.AUTH_SECRET = "test secret";
    const token = signSession({ role: "admin", name: "Admin" });
    expect(verifyToken(token)?.role).toBe("admin");
    const [payload, mac] = token.split(".");
    expect(verifyToken(`${payload}.${mac.slice(0, -1)}x`)).toBeNull();
    expect(verifyToken(signSession({ role: "admin", name: "Admin" }, Date.now() - 1000))).toBeNull();
    expect(verifyToken("not a cookie")).toBeNull();
  });

  it("lets a reviewer write and keeps restore for admins", () => {
    expect(allows("reviewer", "write")).toBe(true);
    expect(allows("reviewer", "restore")).toBe(false);
    expect(allows("reviewer", "security")).toBe(false);
    expect(allows("admin", "restore")).toBe(true);
  });
});
