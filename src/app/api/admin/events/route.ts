import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { db } from "@/lib/db";
import { apiGuard } from "@/lib/auth/guard";
import { audit } from "@/lib/audit";
import { eventInput, slugify } from "@/lib/events/schema";

export async function GET() {
  const g = await apiGuard("events:read"); if ("error" in g) return g.error;
  return NextResponse.json(await db.event.findMany({ orderBy: { startsAt: "desc" }, include: { _count: { select: { tickets: true } } } }));
}

export async function POST(req: Request) {
  const g = await apiGuard("events:write"); if ("error" in g) return g.error;
  const p = eventInput.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0].message }, { status: 400 });
  let slug = slugify(p.data.name);
  if (await db.event.findUnique({ where: { slug } })) slug += "-" + randomBytes(2).toString("hex");
  const ev = await db.event.create({ data: { ...p.data, startsAt: new Date(p.data.startsAt), slug, status: p.data.status ?? "DRAFT" } });
  await audit(g.session.user.id, "event.create", "Event", ev.id, { name: ev.name });
  return NextResponse.json(ev, { status: 201 });
}
