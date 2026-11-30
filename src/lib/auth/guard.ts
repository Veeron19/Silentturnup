import { NextResponse } from "next/server";
import { redirect } from "next/navigation";
import { auth } from "./index";
import { can, type Permission } from "./permissions";

/** For route handlers: returns { session } or { error: Response }. */
export async function apiGuard(perm: Permission) {
  const session = await auth();
  if (!session?.user) return { error: NextResponse.json({ error: "Sign in required." }, { status: 401 }) } as const;
  if (!can(session.user.role, perm)) return { error: NextResponse.json({ error: "You do not have access to this." }, { status: 403 }) } as const;
  return { session } as const;
}

/** For server components and actions: redirects instead of returning. */
export async function pageGuard(perm: Permission) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!can(session.user.role, perm)) redirect("/forbidden");
  return session;
}
