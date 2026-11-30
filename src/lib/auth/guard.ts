import { NextResponse } from "next/server";
import type { Session } from "next-auth";
import { redirect } from "next/navigation";
import { auth } from "./index";
import { can, type Permission } from "./permissions";

type ApiGuardResult =
  | { session: Session }
  | { error: NextResponse };

/** For route handlers: returns { session } or { error: Response }. */
export async function apiGuard(perm: Permission): Promise<ApiGuardResult> {
  const session = await auth();
  if (!session?.user) return { error: NextResponse.json({ error: "Sign in required." }, { status: 401 }) };
  if (!can(session.user.role, perm)) return { error: NextResponse.json({ error: "You do not have access to this." }, { status: 403 }) };
  return { session };
}

/** For server components and actions: redirects instead of returning. */
export async function pageGuard(perm: Permission) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!can(session.user.role, perm)) redirect("/forbidden");
  return session;
}
