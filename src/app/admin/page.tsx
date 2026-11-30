import Link from "next/link";
import { db } from "@/lib/db";
import { pageGuard } from "@/lib/auth/guard";
import { can } from "@/lib/auth/permissions";
import { fmtDate } from "@/lib/time";
import { AdminChangePassword } from "@/components/admin-change-password";

export const dynamic = "force-dynamic";

export default async function Admin() {
  const { user } = await pageGuard("events:read");
  const canWriteEvents = can(user.role, "events:write");
  const [eventCount, publishedCount, draftCount, ticketCount, recentEvents] = await Promise.all([
    db.event.count(),
    db.event.count({ where: { status: "PUBLISHED" } }),
    db.event.count({ where: { status: "DRAFT" } }),
    db.ticket.count(),
    db.event.findMany({
      orderBy: { startsAt: "desc" },
      take: 5,
      select: { id: true, name: true, startsAt: true, status: true, _count: { select: { tickets: true } } },
    }),
  ]);
  const metrics = [
    { label: "Published events", value: publishedCount, detail: `${eventCount} total events`, href: "/admin/events" },
    { label: "Draft events", value: draftCount, detail: "Not visible on the website", href: "/admin/events" },
    { label: "Tickets issued", value: ticketCount, detail: "Across all events", href: "/admin/events" },
  ];

  return (
    <main className="mx-auto max-w-6xl px-6 py-12 md:py-16">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="font-display text-xs uppercase tracking-[0.22em] text-flame">Your workspace</p>
          <h1 className="mt-3 text-4xl sm:text-5xl">Dashboard</h1>
          <p className="mt-3 text-mute">Signed in as {user.name} · {user.role.replaceAll("_", " ").toLowerCase()}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/" className="rounded-full border border-white/20 px-5 py-2.5 text-sm transition hover:border-white/50">View website</Link>
          {canWriteEvents && <Link href="/admin/events/new" className="rounded-full bg-flame px-5 py-2.5 font-display text-sm font-semibold uppercase text-ink transition hover:bg-bone">Create event</Link>}
        </div>
      </header>

      <section aria-label="Overview" className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {metrics.map((metric) => (
          <Link key={metric.label} href={metric.href} className="group rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition hover:border-flame/50">
            <p className="text-sm text-mute">{metric.label}</p>
            <p className="mt-3 font-display text-4xl font-bold">{metric.value.toLocaleString()}</p>
            <p className="mt-2 text-sm text-mute">{metric.detail}</p>
            <span className="mt-5 inline-block text-sm text-flame">Open events <span aria-hidden className="transition group-hover:translate-x-1 inline-block">→</span></span>
          </Link>
        ))}
      </section>

      <section className="mt-12 grid gap-10 lg:grid-cols-[1.4fr_0.6fr]">
        <div>
          <div className="mb-5 flex items-center justify-between gap-4">
            <div>
              <p className="font-display text-xs uppercase tracking-[0.2em] text-mute">Manage your calendar</p>
              <h2 className="mt-2 text-2xl">Recent events</h2>
            </div>
            <Link href="/admin/events" className="text-sm text-flame underline underline-offset-4">All events</Link>
          </div>
          {recentEvents.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/20 p-8">
              <h3 className="text-xl">Your first event starts here.</h3>
              <p className="mt-2 max-w-lg text-sm leading-6 text-mute">Create an event, add ticket waves and publish it when you’re ready. Published events will show up on the public website.</p>
              {canWriteEvents && <Link href="/admin/events/new" className="mt-5 inline-flex rounded-full bg-flame px-5 py-2.5 font-display text-sm font-semibold uppercase text-ink">Create your first event</Link>}
            </div>
          ) : (
            <ul className="divide-y divide-line border-y border-line">
              {recentEvents.map((event) => (
                <li key={event.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                  <div>
                    <Link href={`/admin/events/${event.id}`} className="font-display text-lg uppercase transition hover:text-flame">{event.name}</Link>
                    <p className="mt-1 text-sm text-mute">{fmtDate(event.startsAt)} · {event._count.tickets} tickets issued · {event.status.toLowerCase()}</p>
                  </div>
                  {canWriteEvents && <Link href={`/admin/events/${event.id}/waves`} className="text-sm text-flame underline underline-offset-4">Ticket waves</Link>}
                </li>
              ))}
            </ul>
          )}
        </div>

        <aside className="h-fit rounded-2xl border border-white/10 bg-panel p-6">
          <p className="font-display text-xs uppercase tracking-[0.2em] text-flame">Quick start</p>
          <h2 className="mt-3 text-2xl">A few steps to launch</h2>
          <ol className="mt-5 space-y-4 text-sm leading-6 text-mute">
            <li><span className="mr-2 font-display text-flame">01</span> Create an event with its date, venue and capacity.</li>
            <li><span className="mr-2 font-display text-flame">02</span> Set up ticket waves, prices and quantities.</li>
            <li><span className="mr-2 font-display text-flame">03</span> Publish when you’re ready for guests to book.</li>
          </ol>
          {canWriteEvents && <Link href="/admin/events" className="mt-6 inline-flex text-sm text-bone underline decoration-flame underline-offset-4">Manage events <span aria-hidden className="ml-1">↗</span></Link>}
        </aside>
      </section>
      <AdminChangePassword />
    </main>
  );
}
