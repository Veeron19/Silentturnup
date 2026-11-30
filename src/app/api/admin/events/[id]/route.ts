import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiGuard } from "@/lib/auth/guard";
import { audit } from "@/lib/audit";
import { eventPatch } from "@/lib/events/schema";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: Ctx) {
  const g = await apiGuard("events:read"); if ("error" in g) return g.error;
  const ev = await db.event.findUnique({ where: { id: (await params).id }, include: { waves: true } });
  return ev ? NextResponse.json(ev) : NextResponse.json({ error: "Event not found." }, { status: 404 });
}

export async function PATCH(req: Request, { params }: Ctx) {
  const g = await apiGuard("events:write"); if ("error" in g) return g.error;
  const id = (await params).id;
  const p = eventPatch.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0].message }, { status: 400 });
  if (p.data.status === "PUBLISHED" && (await db.ticketWave.count({ where: { eventId: id } })) === 0)
    return NextResponse.json({ error: "Add ticket waves before publishing." }, { status: 409 });
  const { startsAt, ...rest } = p.data;
  try {
    const ev = await db.event.update({ where: { id }, data: { ...rest, ...(startsAt && { startsAt: new Date(startsAt) }) } });
    await audit(g.session.user.id, "event.update", "Event", id, p.data);
    return NextResponse.json(ev);
  } catch { return NextResponse.json({ error: "Event not found." }, { status: 404 }); }
}

export async function DELETE(_: Request, { params }: Ctx) {
  const g = await apiGuard("events:write"); if ("error" in g) return g.error;
  const id = (await params).id;
  if (await db.order.count({ where: { eventId: id } }) > 0)
    return NextResponse.json({ error: "This event has orders. Cancel it instead of deleting." }, { status: 409 });
  await db.event.delete({ where: { id } }).catch(() => null);
  await audit(g.session.user.id, "event.delete", "Event", id);
  return NextResponse.json({ ok: true });
}
