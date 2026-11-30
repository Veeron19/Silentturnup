import { beforeEach, describe, expect, it, vi } from "vitest";

const { apiGuard, findUnique, update, compare, hash, audit, rateLimit } = vi.hoisted(() => ({
  apiGuard: vi.fn(),
  findUnique: vi.fn(),
  update: vi.fn(),
  compare: vi.fn(),
  hash: vi.fn(),
  audit: vi.fn(),
  rateLimit: vi.fn(),
}));

vi.mock("@/lib/auth/guard", () => ({ apiGuard }));
vi.mock("@/lib/db", () => ({ db: { user: { findUnique, update } } }));
vi.mock("@/lib/audit", () => ({ audit }));
vi.mock("@/lib/rate-limit", () => ({ rateLimit }));
vi.mock("bcryptjs", () => ({ default: { compare, hash } }));

import { POST } from "@/app/api/admin/password/route";

const session = { user: { id: "admin-1", role: "SUPER_ADMIN" } };
const request = (body: object) => new Request("http://localhost/api/admin/password", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

describe("admin password change", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiGuard.mockResolvedValue({ session });
    rateLimit.mockReturnValue(true);
    findUnique.mockResolvedValue({ passwordHash: "old-hash", isActive: true });
    compare.mockImplementation(async (password: string) => password === "old-password");
    hash.mockResolvedValue("new-hash");
    update.mockResolvedValue({});
    audit.mockResolvedValue({});
  });

  it("verifies the current password, saves a hash, and audits the change", async () => {
    const response = await POST(request({ currentPassword: "old-password", newPassword: "a-strong-new-password" }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(update).toHaveBeenCalledWith({ where: { id: "admin-1" }, data: { passwordHash: "new-hash" } });
    expect(audit).toHaveBeenCalledWith("admin-1", "user.password_change", "User", "admin-1");
  });

  it("rejects an incorrect current password without updating the account", async () => {
    const response = await POST(request({ currentPassword: "wrong-password", newPassword: "a-strong-new-password" }));

    expect(response.status).toBe(400);
    expect(update).not.toHaveBeenCalled();
  });

  it("requires an active authenticated admin", async () => {
    apiGuard.mockResolvedValue({ error: Response.json({ error: "Sign in required." }, { status: 401 }) });

    const response = await POST(request({ currentPassword: "old-password", newPassword: "a-strong-new-password" }));

    expect(response.status).toBe(401);
    expect(findUnique).not.toHaveBeenCalled();
  });

  it("rejects passwords shorter than 12 characters", async () => {
    const response = await POST(request({ currentPassword: "old-password", newPassword: "short" }));

    expect(response.status).toBe(400);
    expect(update).not.toHaveBeenCalled();
  });
});
