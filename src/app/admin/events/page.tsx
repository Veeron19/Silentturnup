import Link from "next/link";
import { db } from "@/lib/db";
import { pageGuard } from "@/lib/auth/guard";
import { can } from "@/lib/auth/permissions";
import { fmtDate } from "@/lib/time";
import { EventActions } from "@/components/event-actions";
export const dynamic = "force-dynamic";
export default async function AdminEvents() {
  const { user } = await pageGuard("events:read");
  const events = await db.event.findMany({ orderBy: { startsAt: "desc" }, include: { _count: { select: { tickets: true } } } });
  const write = can(user.role, "events:write");
  return (
    <main className="mx-auto max-w-5xl px-6 py-16">
      <div className="mb-8 flex items-center justify-between"><h1 className="text-4xl">Events</h1>
        {write && <Link href="/admin/events/new" className="rounded-full bg-flame px-6 py-2 font-display font-semibold uppercase text-ink">New event</Link>}</div>
      {events.length === 0 && <p className="text-mute">No events yet. Create your first one.</p>}
      <ul className="divide-y divide-line border-y border-line">
        {events.map((e) => (
          <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div><Link href={`/admin/events/${e.id}`} className="font-display text-lg uppercase">{e.name}</Link>
              <p className="text-sm text-mute">{fmtDate(e.startsAt)} · {e.status.toLowerCase()} · {e._count.tickets}/{e.capacity} tickets</p></div>
            {write && <Link href={`/admin/events/${e.id}/waves`} className="text-sm">Ticket waves</Link>}
            {write && <EventActions id={e.id} status={e.status} />}
          </li>
        ))}
      </ul>
    </main>
  );
}
