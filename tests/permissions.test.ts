import { describe, expect, it } from "vitest";
import { ADMIN_ROLES, can, ROUTE_RULES } from "../src/lib/auth/permissions";
describe("roles", () => {
  it("verification staff can scan but not see payments", () => {
    expect(can("VERIFICATION_STAFF", "checkin:scan")).toBe(true);
    expect(can("VERIFICATION_STAFF", "payments:read")).toBe(false);
  });
  it("finance cannot edit events; event manager cannot see payments", () => {
    expect(can("FINANCE_MANAGER", "events:write")).toBe(false);
    expect(can("EVENT_MANAGER", "payments:read")).toBe(false);
  });
  it("customers have no staff permissions", () => expect(can("CUSTOMER", "events:read")).toBe(false));
  it("only admin dashboard roles are accepted for administrator sign-in", () => {
    expect(ADMIN_ROLES).toEqual(["SUPER_ADMIN", "EVENT_MANAGER", "FINANCE_MANAGER"]);
    expect(ADMIN_ROLES).not.toContain("CUSTOMER");
    expect(ADMIN_ROLES).not.toContain("VERIFICATION_STAFF");
  });
  it("only super admin manages users", () => expect(can("EVENT_MANAGER", "users:manage")).toBe(false));
  it("scan route excludes finance", () => expect(ROUTE_RULES.find(r => r.prefix === "/scan")!.roles).not.toContain("FINANCE_MANAGER"));
});
