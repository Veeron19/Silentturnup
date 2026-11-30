// Edge-safe: no database or Node-only imports here (used by middleware).
export const ROLES = ["SUPER_ADMIN", "EVENT_MANAGER", "FINANCE_MANAGER", "VERIFICATION_STAFF", "CUSTOMER"] as const;
export type AppRole = (typeof ROLES)[number];
export const STAFF_ROLES: AppRole[] = ["SUPER_ADMIN", "EVENT_MANAGER", "FINANCE_MANAGER", "VERIFICATION_STAFF"];
export const ADMIN_ROLES: AppRole[] = ["SUPER_ADMIN", "EVENT_MANAGER", "FINANCE_MANAGER"];

export type Permission =
  | "events:read" | "events:write" | "tickets:resend" | "attendees:export"
  | "payments:read" | "refunds:manage" | "analytics:read"
  | "checkin:scan" | "checkin:read" | "users:manage" | "audit:read";

const A = (...p: Permission[]) => new Set<Permission>(p);
export const PERMISSIONS: Record<AppRole, Set<Permission>> = {
  SUPER_ADMIN: A("events:read", "events:write", "tickets:resend", "attendees:export", "payments:read", "refunds:manage", "analytics:read", "checkin:scan", "checkin:read", "users:manage", "audit:read"),
  EVENT_MANAGER: A("events:read", "events:write", "tickets:resend", "attendees:export", "analytics:read", "checkin:read"),
  FINANCE_MANAGER: A("events:read", "payments:read", "refunds:manage", "analytics:read", "attendees:export"),
  VERIFICATION_STAFF: A("checkin:scan", "checkin:read"),
  CUSTOMER: A(),
};
export const can = (role: AppRole | undefined, perm: Permission) => !!role && PERMISSIONS[role].has(perm);

// Page-level rules checked by middleware. Server code must still call the guards.
export const ROUTE_RULES: { prefix: string; roles: AppRole[] }[] = [
  { prefix: "/admin", roles: ["SUPER_ADMIN", "EVENT_MANAGER", "FINANCE_MANAGER"] },
  { prefix: "/scan", roles: ["SUPER_ADMIN", "VERIFICATION_STAFF"] },
];
