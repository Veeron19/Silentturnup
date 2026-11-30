import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { pageGuard } from "@/lib/auth/guard";
import { WaveForm } from "@/components/wave-form";
export const dynamic = "force-dynamic";
export default async function Waves({ params }: { params: Promise<{ id: string }> }) {
  await pageGuard("events:write");
  const ev = await db.event.findUnique({ where: { id: (await params).id }, include: { waves: { include: { inventory: true } } } });
  if (!ev) notFound();
  const waves = ev.waves.map((w) => ({ key: w.key, name: w.name, price: w.price, quantity: w.quantity, opensAt: w.opensAt.toISOString(), closesAt: w.closesAt.toISOString(),
    maxPerCustomer: w.maxPerCustomer, promoText: w.promoText, openNextOnSellout: w.openNextOnSellout, rolloverUnsold: w.rolloverUnsold, sold: w.inventory?.sold ?? 0, reserved: w.inventory?.reserved ?? 0 }));
  return <main className="mx-auto max-w-5xl px-6 py-16"><h1 className="mb-2 text-4xl">Ticket waves</h1><p className="mb-8 text-mute">{ev.name}</p><WaveForm eventId={ev.id} waves={waves} capacity={ev.capacity} /></main>;
}
