import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { pageGuard } from "@/lib/auth/guard";
import { EventForm } from "@/components/event-form";
export default async function EditEvent({ params }: { params: Promise<{ id: string }> }) {
  await pageGuard("events:write");
  const ev = await db.event.findUnique({ where: { id: (await params).id } });
  if (!ev) notFound();
  return <main className="mx-auto max-w-5xl px-6 py-16"><h1 className="mb-8 text-4xl">Edit event</h1>
    <EventForm event={{ ...ev, startsAt: ev.startsAt.toISOString() }} /></main>;
}
