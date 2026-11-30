"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
export function EventActions({ id, status }: { id: string; status: string }) {
  const router = useRouter(); const [err, setErr] = useState("");
  async function call(method: string, body?: object) {
    setErr("");
    const r = await fetch(`/api/admin/events/${id}`, { method, headers: { "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
    if (!r.ok) return setErr((await r.json()).error);
    router.refresh();
  }
  return (
    <span className="flex items-center gap-3 text-sm">
      <button onClick={() => call("PATCH", { status: status === "PUBLISHED" ? "DRAFT" : "PUBLISHED" })} className="text-flame">{status === "PUBLISHED" ? "Unpublish" : "Publish"}</button>
      <button onClick={() => confirm("Delete this event?") && call("DELETE")} className="text-mute hover:text-flame">Delete</button>
      {err && <span role="alert" className="text-flame">{err}</span>}
    </span>
  );
}
