import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { apiGuard } from "@/lib/auth/guard";
import { audit } from "@/lib/audit";

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email(),
  role: z.enum(["EVENT_MANAGER", "FINANCE_MANAGER", "VERIFICATION_STAFF"]), // super admins come from the seed only
  password: z.string().min(10).max(72),
});

export async function POST(req: Request) {
  const g = await apiGuard("users:manage");
  if ("error" in g) return g.error;
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0].message }, { status: 400 });
  if (await db.user.findUnique({ where: { email: p.data.email } }))
    return NextResponse.json({ error: "That email is already in use." }, { status: 409 });
  const { password, ...rest } = p.data;
  const u = await db.user.create({ data: { ...rest, passwordHash: await bcrypt.hash(password, 12) } });
  await audit(g.session.user.id, "user.create_staff", "User", u.id, { role: u.role });
  return NextResponse.json({ id: u.id }, { status: 201 });
}
