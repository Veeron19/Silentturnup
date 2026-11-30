import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getWaveState } from "@/lib/waves/state";
export const dynamic = "force-dynamic";
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const ev = await db.event.findUnique({ where: { slug: (await params).slug }, select: { id: true, status: true } });
  if (!ev || ev.status === "DRAFT") return NextResponse.json({ error: "Event not found." }, { status: 404 });
  const { waves, active } = await getWaveState(ev.id);
  return NextResponse.json({ serverTime: new Date().toISOString(), activeWaveId: active?.id ?? null,
    waves: waves.map((w) => ({ id: w.id, key: w.key, name: w.name, price: w.price, status: w.status, available: w.available, opensAt: w.opensAt, closesAt: w.closesAt, maxPerCustomer: w.maxPerCustomer, promoText: w.promoText })) },
    { headers: { "Cache-Control": "no-store" } });
}
