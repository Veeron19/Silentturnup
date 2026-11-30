import Link from "next/link";
import { db } from "@/lib/db";
import { fmtDate } from "@/lib/time";
export const dynamic = "force-dynamic";
export default async function Events() {
  const events = await db.event.findMany({ where: { status: "PUBLISHED", startsAt: { gt: new Date() } }, orderBy: { startsAt: "asc" }, include: { waves: { select: { price: true } } } });
  return (
    <main className="min-h-screen">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <Link href="/" className="font-display font-bold uppercase">Silent turnup</Link>
          <nav aria-label="Main navigation" className="flex items-center gap-5 text-sm">
            <Link href="/" className="text-mute transition hover:text-bone">Home</Link>
            <Link href="/login" className="rounded-full border border-white/25 px-4 py-1.5 transition hover:border-flame hover:text-flame">Admin sign in</Link>
          </nav>
        </div>
      </header>
      <section className="bg-[radial-gradient(ellipse_at_75%_0%,#3a1c11_0%,#0a0a0a_62%)]">
        <div className="mx-auto max-w-7xl px-6 pb-14 pt-16 md:pb-20 md:pt-24">
          <p className="mb-4 font-display text-xs uppercase tracking-[0.24em] text-flame">Make a plan</p>
          <h1 className="max-w-3xl text-5xl sm:text-7xl">Nights worth getting out for.</h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-bone/65">Game nights, socials and parties in Nairobi. Find your next experience and save your spot.</p>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-6 py-12 md:py-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
          <div>
            <p className="font-display text-xs uppercase tracking-[0.2em] text-mute">The calendar</p>
            <h2 className="mt-3 text-3xl sm:text-4xl">Upcoming events</h2>
          </div>
          <p className="text-sm text-mute">{events.length ? `${events.length} ${events.length === 1 ? "event" : "events"} to explore` : "New dates announced here"}</p>
        </div>
        {events.length === 0 ? (
          <div className="grid gap-8 rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.06] to-transparent p-8 sm:p-12 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <p className="font-display text-xs uppercase tracking-[0.22em] text-flame">A little pause between plans</p>
              <h3 className="mt-4 max-w-2xl text-3xl sm:text-4xl">There are no upcoming events just yet.</h3>
              <p className="mt-4 max-w-xl leading-7 text-mute">We’re putting the next good night together. In the meantime, get on the list and we’ll let you know when tickets are available.</p>
            </div>
            <Link href="/#newsletter" className="w-fit rounded-full bg-flame px-6 py-3 font-display text-sm font-semibold uppercase text-ink transition hover:bg-bone">Get event updates <span aria-hidden>↗</span></Link>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-3">
            {events.map((e) => (
              <Link key={e.id} href={`/events/${e.slug}`} className="group overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] transition hover:-translate-y-1 hover:border-flame/50">
                <div className="aspect-[4/3] bg-gradient-to-br from-[#2a1a12] via-panel to-ink bg-cover bg-center" style={e.posterUrl ? { backgroundImage: `url(${e.posterUrl})` } : undefined} />
                <div className="p-6"><h2 className="text-2xl">{e.name}</h2><p className="mt-2 text-mute">{fmtDate(e.startsAt)}, {e.location}</p>
                  <p className="mt-4 flex items-baseline justify-between"><span className="text-flame">{e.waves.length ? `From KES ${Math.min(...e.waves.map((w) => w.price)).toLocaleString()}` : "Tickets soon"}</span><span className="text-sm underline decoration-flame underline-offset-4 group-hover:text-flame">Explore <span aria-hidden>↗</span></span></p></div>
              </Link>
            ))}
          </div>
        )}
      </section>
      <footer className="mt-10 border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm text-mute">
          <p>Silent turnup · Nairobi, Kenya</p>
          <Link href="/" className="transition hover:text-bone">Back to home ↑</Link>
        </div>
      </footer>
    </main>
  );
}
