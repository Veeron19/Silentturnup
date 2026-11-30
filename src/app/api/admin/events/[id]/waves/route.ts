import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiGuard } from "@/lib/auth/guard";
import { audit } from "@/lib/audit";
import { validateWaves, wavesBody } from "@/lib/waves/validate";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await apiGuard("events:write"); if ("error" in g) return g.error;
  const id = (await params).id;
  const p = wavesBody.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0].message }, { status: 400 });
  const ev = await db.event.findUnique({ where: { id } });
  if (!ev) return NextResponse.json({ error: "Event not found." }, { status: 404 });
  const bad = validateWaves(p.data.waves, ev.capacity, ev.startsAt);
  if (bad) return NextResponse.json({ error: bad }, { status: 400 });
  try {
    await db.$transaction(async (tx) => {
      const existing = await tx.ticketWave.findMany({ where: { eventId: id }, include: { inventory: true } });
      const keep = new Set(p.data.waves.map((w) => w.key));
      for (const old of existing.filter((w) => !keep.has(w.key))) {
        if (await tx.order.count({ where: { waveId: old.id } })) throw new Error(`${old.name} already has orders and cannot be removed.`);
        await tx.ticketWave.delete({ where: { id: old.id } });
      }
      for (const w of p.data.waves) {
        const data = { name: w.name, price: w.price, quantity: w.quantity, opensAt: new Date(w.opensAt), closesAt: new Date(w.closesAt),
          maxPerCustomer: w.maxPerCustomer, promoText: w.promoText ?? null, openNextOnSellout: w.openNextOnSellout, rolloverUnsold: w.rolloverUnsold };
        const cur = existing.find((x) => x.key === w.key);
        if (!cur) { await tx.ticketWave.create({ data: { ...data, key: w.key, eventId: id, inventory: { create: { total: w.quantity } } } }); continue; }
        const inv = cur.inventory!, newTotal = inv.total + (w.quantity - cur.quantity); // shift by the change, preserving any rolled-over tickets
        if (newTotal < inv.sold + inv.reserved) throw new Error(`${w.name}: ${inv.sold + inv.reserved} tickets are already sold or held, so the quantity cannot go that low.`);
        await tx.ticketWave.update({ where: { id: cur.id }, data });
        await tx.ticketInventory.update({ where: { waveId: cur.id }, data: { total: newTotal } });
      }
    });
  } catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 409 }); }
  await audit(g.session.user.id, "event.waves_update", "Event", id, { waves: p.data.waves.map((w) => w.key) });
  return NextResponse.json({ ok: true });
}
