import { pageGuard } from "@/lib/auth/guard";
import { EventForm } from "@/components/event-form";
export default async function NewEvent() {
  await pageGuard("events:write");
  return <main className="mx-auto max-w-5xl px-6 py-16"><h1 className="mb-8 text-4xl">New event</h1><EventForm /></main>;
}
