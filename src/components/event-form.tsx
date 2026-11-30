"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { eatInputToIso, isoToEatInput } from "@/lib/time";

type Ev = { id: string; name: string; description: string; location: string; startsAt: string; capacity: number; status: string; posterUrl: string | null; bannerUrl: string | null; videoUrl: string | null };

async function upload(file: File, kind: "image" | "video") {
  const s = await (await fetch("/api/admin/upload", { method: "POST" })).json();
  if (s.error) throw new Error(s.error);
  const fd = new FormData();
  fd.set("file", file); fd.set("api_key", s.apiKey); fd.set("timestamp", String(s.timestamp)); fd.set("folder", s.folder); fd.set("signature", s.signature);
  const r = await fetch(`https://api.cloudinary.com/v1_1/${s.cloudName}/${kind}/upload`, { method: "POST", body: fd });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error?.message ?? "Upload failed.");
  return j.secure_url as string;
}

export function EventForm({ event, canPublish = true }: { event?: Ev; canPublish?: boolean }) {
  const router = useRouter();
  const [media, setMedia] = useState({ posterUrl: event?.posterUrl ?? null, bannerUrl: event?.bannerUrl ?? null, videoUrl: event?.videoUrl ?? null });
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);

  async function pick(key: keyof typeof media, file: File | undefined, kind: "image" | "video") {
    if (!file) return; setErr("");
    try { setMedia((m) => ({ ...m, [key]: "" })); const url = await upload(file, kind); setMedia((m) => ({ ...m, [key]: url })); }
    catch (e) { setErr((e as Error).message); setMedia((m) => ({ ...m, [key]: event?.[key] ?? null })); }
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr(""); setBusy(true);
    const f = new FormData(e.currentTarget);
    const body = { name: f.get("name"), description: f.get("description"), location: f.get("location"), startsAt: eatInputToIso(String(f.get("startsAt"))),
      capacity: Number(f.get("capacity")), status: f.get("status") || undefined, ...media };
    const r = await fetch(event ? `/api/admin/events/${event.id}` : "/api/admin/events", { method: event ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setBusy(false);
    if (!r.ok) return setErr((await r.json()).error);
    router.push("/admin/events"); router.refresh();
  }
  const input = "glass w-full rounded-xl px-4 py-3", label = "flex flex-col gap-1 text-sm text-mute";
  return (
    <form onSubmit={submit} className="flex max-w-2xl flex-col gap-4">
      <label className={label}>Event name<input name="name" required defaultValue={event?.name} className={input} /></label>
      <label className={label}>Description<textarea name="description" required rows={5} defaultValue={event?.description} className={input} /></label>
      <label className={label}>Location<input name="location" required defaultValue={event?.location} className={input} /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>Starts (Nairobi time)<input name="startsAt" type="datetime-local" required defaultValue={event ? isoToEatInput(event.startsAt) : ""} className={input} /></label>
        <label className={label}>Maximum capacity<input name="capacity" type="number" min={1} required defaultValue={event?.capacity} className={input} /></label>
      </div>
      <label className={label}>Status
        <select name="status" defaultValue={event?.status ?? "DRAFT"} className={input}>
          <option value="DRAFT">Draft (hidden)</option>
          <option value="PUBLISHED" disabled={!canPublish}>Published (visible)</option>
          <option value="CANCELLED">Cancelled</option><option value="COMPLETED">Completed</option>
        </select></label>
      {([["posterUrl", "Poster image", "image"], ["bannerUrl", "Banner image", "image"], ["videoUrl", "Promo video", "video"]] as const).map(([k, l, kind]) => (
        <label key={k} className={label}>{l}
          <input type="file" accept={kind === "image" ? "image/*" : "video/*"} onChange={(e) => pick(k, e.target.files?.[0], kind)} className={input} />
          {media[k] === "" ? <span>Uploading…</span> : media[k] && (kind === "image" ? <img src={media[k]!} alt="" className="mt-1 h-24 rounded-lg object-cover" /> : <span className="truncate text-flame">{media[k]}</span>)}
        </label>
      ))}
      {err && <p role="alert" className="text-flame">{err}</p>}
      <button disabled={busy} className="self-start rounded-full bg-flame px-8 py-3 font-display font-semibold uppercase text-ink">{event ? "Save changes" : "Create event"}</button>
    </form>
  );
}
