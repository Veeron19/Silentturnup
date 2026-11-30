import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { apiGuard } from "@/lib/auth/guard";
import { audit } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit";

const schema = z.object({
  currentPassword: z.string().min(1).max(72),
  newPassword: z.string().min(12).max(72),
});

export async function POST(req: Request): Promise<NextResponse> {
  const g = await apiGuard("events:read");
  if ("error" in g) return g.error;

  if (!rateLimit(`password-change:${g.session.user.id}`, 5, 15 * 60_000))
    return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  const user = await db.user.findUnique({
    where: { id: g.session.user.id },
    select: { passwordHash: true, isActive: true },
  });
  if (!user?.isActive)
    return NextResponse.json({ error: "Your administrator account is inactive." }, { status: 403 });

  if (!await bcrypt.compare(parsed.data.currentPassword, user.passwordHash))
    return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });

  if (await bcrypt.compare(parsed.data.newPassword, user.passwordHash))
    return NextResponse.json({ error: "Choose a new password different from your current one." }, { status: 400 });

  const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
  await db.user.update({ where: { id: g.session.user.id }, data: { passwordHash } });
  await audit(g.session.user.id, "user.password_change", "User", g.session.user.id);

  return NextResponse.json({ ok: true });
}
