"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { eatInputToIso, isoToEatInput } from "@/lib/time";

const KEYS = [["EARLY_BIRD", "Early Bird", true], ["SECOND_WAVE", "Second Wave", false], ["THIRD_WAVE", "Third Wave", false]] as const;
export type WaveDto = { key: string; name: string; price: number; quantity: number; opensAt: string; closesAt: string; maxPerCustomer: number; promoText: string | null; openNextOnSellout: boolean; rolloverUnsold: boolean; sold: number; reserved: number };

export function WaveForm({ eventId, waves, capacity }: { eventId: string; waves: WaveDto[]; capacity: number }) {
  const router = useRouter();
  const by = Object.fromEntries(waves.map((w) => [w.key, w])) as Record<string, WaveDto | undefined>;
  const [on, setOn] = useState<Record<string, boolean>>({ EARLY_BIRD: true, SECOND_WAVE: !!by.SECOND_WAVE, THIRD_WAVE: !!by.THIRD_WAVE });
  const [msg, setMsg] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr(""); setMsg(""); setBusy(true);
    const f = new FormData(e.currentTarget);
    const get = (k: string, n: string) => String(f.get(`${k}.${n}`) ?? "");
    const body = { waves: KEYS.filter(([k]) => on[k]).map(([k]) => ({
      key: k, name: get(k, "name"), price: Number(get(k, "price")), quantity: Number(get(k, "quantity")),
      opensAt: eatInputToIso(get(k, "opensAt")), closesAt: eatInputToIso(get(k, "closesAt")),
      maxPerCustomer: Number(get(k, "max")), promoText: get(k, "promo") || null,
      openNextOnSellout: f.get(`${k}.next`) === "on", rolloverUnsold: f.get(`${k}.roll`) === "on" })) };
    const r = await fetch(`/api/admin/events/${eventId}/waves`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setBusy(false);
    if (!r.ok) return setErr((await r.json()).error);
    setMsg("Ticket waves saved."); router.refresh();
  }
  const input = "glass w-full rounded-lg px-3 py-2", label = "flex flex-col gap-1 text-sm text-mute";
  return (
    <form onSubmit={submit} className="flex max-w-3xl flex-col gap-6">
      <p className="text-mute">Event capacity: {capacity}. Wave quantities must not add up to more than this. Times are Nairobi time.</p>
      {KEYS.map(([k, title, required]) => { const w = by[k]; return (
        <fieldset key={k} className="glass grid gap-3 rounded-2xl p-5 sm:grid-cols-2">
          <legend className="px-2 font-display text-lg uppercase">{title}</legend>
          {!required && <label className="flex items-center gap-2 sm:col-span-2"><input type="checkbox" checked={on[k]} onChange={(e) => setOn({ ...on, [k]: e.target.checked })} />Use this wave</label>}
          {on[k] && <>
            <input type="hidden" name={`${k}.name`} value={title} />
            <label className={label}>Price (KES)<input name={`${k}.price`} type="number" min={1} required defaultValue={w?.price} className={input} /></label>
            <label className={label}>Tickets available<input name={`${k}.quantity`} type="number" min={1} required defaultValue={w?.quantity} className={input} /></label>
            <label className={label}>Opens<input name={`${k}.opensAt`} type="datetime-local" required defaultValue={w && isoToEatInput(w.opensAt)} className={input} /></label>
            <label className={label}>Closes<input name={`${k}.closesAt`} type="datetime-local" required defaultValue={w && isoToEatInput(w.closesAt)} className={input} /></label>
            <label className={label}>Max tickets per customer<input name={`${k}.max`} type="number" min={1} max={50} required defaultValue={w?.maxPerCustomer ?? 5} className={input} /></label>
            <label className={label}>Promo text (optional)<input name={`${k}.promo`} defaultValue={w?.promoText ?? ""} className={input} /></label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name={`${k}.next`} defaultChecked={w?.openNextOnSellout ?? true} />Open the next wave early if this one sells out</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name={`${k}.roll`} defaultChecked={w?.rolloverUnsold ?? false} />Move unsold tickets to the next wave when this one closes</label>
            {w && <p className="text-sm text-mute sm:col-span-2">Sold {w.sold}, held for pending payments {w.reserved}.</p>}
          </>}
        </fieldset>); })}
      {err && <p role="alert" className="text-flame">{err}</p>}{msg && <p role="status" className="text-bone">{msg}</p>}
      <button disabled={busy} className="self-start rounded-full bg-flame px-8 py-3 font-display font-semibold uppercase text-ink">Save ticket waves</button>
    </form>
  );
}
