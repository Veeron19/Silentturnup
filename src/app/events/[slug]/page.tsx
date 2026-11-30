import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { fmtDate } from "@/lib/time";
import { getWaveState } from "@/lib/waves/state";
import { TicketPurchase } from "@/components/ticket-purchase";
export const dynamic = "force-dynamic";
export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const ev = await db.event.findUnique({ where: { slug: (await params).slug } });
  if (!ev || ev.status === "DRAFT") notFound();
  const { waves } = await getWaveState(ev.id);
  const label = (w: (typeof waves)[number]) => ({ OPEN: `On sale now · ${w.available} left`, UPCOMING: `Opens ${fmtDate(w.opensAt)}`, CLOSED: "Closed", SOLD_OUT: "Sold out" })[w.status];
  const bg = ev.bannerUrl ?? ev.posterUrl;
  return (
    <main>
      <section className="relative flex min-h-[60svh] items-end bg-panel bg-cover bg-center" style={bg ? { backgroundImage: `url(${bg})` } : undefined}>
        <div className="absolute inset-0 bg-gradient-to-t from-ink to-ink/30" />
        <div className="relative mx-auto w-full max-w-5xl px-6 pb-12">
          <Link href="/events" className="text-sm text-bone/70">All events</Link>
          <h1 className="mt-3 text-5xl sm:text-7xl">{ev.name}</h1>
          <p className="mt-4 text-lg">{fmtDate(ev.startsAt)} · {ev.location}</p>
          {ev.status === "CANCELLED" && <p className="mt-3 text-flame">This event has been cancelled.</p>}
        </div>
      </section>
      <section className="mx-auto grid max-w-5xl gap-12 px-6 py-16 md:grid-cols-[1.3fr_1fr]">
        <div>
          <p className="whitespace-pre-line leading-8">{ev.description}</p>
          {ev.videoUrl && <video src={ev.videoUrl} controls playsInline className="mt-8 w-full rounded-xl" />}
        </div>
        <aside className="glass h-fit rounded-2xl p-6">
          <h2 className="mb-4 text-2xl">Tickets</h2>
          {waves.length === 0 ? <p className="text-mute">Ticket sales open soon.</p> : (
            <ul className="space-y-3">{waves.map((w) => (
              <li key={w.id} className={`flex justify-between border-b border-line pb-3 ${w.status === "OPEN" ? "" : "opacity-60"}`}>
                <span>{w.name}<span className="block text-sm text-mute">{label(w)}</span>{w.promoText && <span className="block text-sm text-flame">{w.promoText}</span>}</span>
                <b className="text-flame">KES {w.price.toLocaleString()}</b>
              </li>))}</ul>)}
          {ev.status === "PUBLISHED" && ev.startsAt > new Date() && (
            <TicketPurchase eventId={ev.id} waves={waves.map((w) => ({ id: w.id, name: w.name, price: w.price, status: w.status, available: w.available, maxPerCustomer: w.maxPerCustomer }))} />
          )}
        </aside>
      </section>
    </main>
  );
}
