"use client";
import { useEffect, useRef, useState } from "react";

type W = { id: string; name: string; price: number; status: string; available: number; maxPerCustomer: number };
type Step = "form" | "waiting" | "paid" | "test-paid" | "failed";

export function TicketPurchase({ eventId, waves }: { eventId: string; waves: W[] }) {
  const open = waves.filter((w) => w.status === "OPEN");
  const [waveId, setWaveId] = useState(open[0]?.id ?? "");
  const [qty, setQty] = useState(1);
  const [names, setNames] = useState<string[]>([]);
  const [step, setStep] = useState<Step>("form");
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const [order, setOrder] = useState(""); const [email, setEmail] = useState("");
  const [testNoticeOpen, setTestNoticeOpen] = useState(true);
  const key = useRef(crypto.randomUUID());
  const wave = open.find((w) => w.id === waveId);
  const max = Math.min(wave?.maxPerCustomer ?? 1, wave?.available ?? 1);

  useEffect(() => {
    if (step !== "waiting" || !order) return;
    const started = Date.now();
    const t = setInterval(async () => {
      const r = await fetch(`/api/orders/${order}/status?key=${key.current}`).catch(() => null);
      if (r?.ok) {
        const j = await r.json(); setMsg(j.message);
        if (j.status === "PAID") { setStep("paid"); clearInterval(t); }
        else if (j.status === "TEST_PAID") { setStep("test-paid"); clearInterval(t); }
        else if (j.status !== "WAITING") { setStep("failed"); clearInterval(t); }
      }
      if (Date.now() - started > 180_000) { setMsg("Still waiting for confirmation. If you completed the payment, your tickets will appear here shortly; keep this page open."); }
    }, 3000);
    return () => clearInterval(t);
  }, [step, order]);

  async function checkout(form: HTMLFormElement, testMode: boolean) {
    setBusy(true); setMsg("");
    const f = new FormData(form);
    const buyerName = String(f.get("name")), buyerEmail = String(f.get("email"));
    try {
      const response = await fetch(testMode ? "/api/checkout/demo" : "/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId, waveId, quantity: qty, attendeeNames: names.slice(0, qty), idempotencyKey: key.current,
          buyer: { name: buyerName, email: buyerEmail, phone: String(f.get("phone")) },
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        setMsg(result.error ?? "Checkout could not be started. Please try again.");
        return;
      }
      setOrder(result.orderNumber);
      setEmail(buyerEmail);
      setStep(testMode ? "test-paid" : "waiting");
      if (testMode) setTestNoticeOpen(true);
      setMsg(testMode ? result.message : "Please complete the payment on your phone.");
    } catch {
      setMsg("We couldn’t connect. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  function pay(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void checkout(e.currentTarget, false);
  }
  function retry() { key.current = crypto.randomUUID(); setStep("form"); setMsg(""); setOrder(""); }

  if (open.length === 0) return <p className="mt-4 text-sm text-mute">No tickets are on sale right now.</p>;
  if (step === "waiting") return (
    <div className="mt-6 space-y-2" role="status"><p className="font-display text-lg uppercase">Check your phone</p><p className="text-mute">{msg}</p><p className="text-sm text-mute">Enter your M-Pesa PIN to approve KES {((wave?.price ?? 0) * qty).toLocaleString()}. Do not close this page.</p></div>);
  if (step === "paid") return (
    <div className="mt-6 space-y-3" role="status"><p className="font-display text-lg uppercase text-flame">Payment successful</p>
      <p>Your tickets are ready. A copy will be emailed to {email}.</p>
      <a href={`/api/orders/${order}/tickets?key=${key.current}`} className="inline-block rounded-full bg-flame px-6 py-2 font-display font-semibold uppercase text-ink">Download tickets (PDF)</a>
      <p className="text-sm text-mute">Order {order}. Save the PDF: every ticket has its own QR code.</p></div>);
  if (step === "test-paid") return (
    <>
      <div className="mt-6 space-y-3" role="status">
        <p className="font-display text-lg uppercase text-flame">Test preview available</p>
        <p className="text-sm text-mute">Order {order}</p>
        <a href={`/api/orders/${order}/tickets?key=${key.current}`} className="inline-block rounded-full bg-flame px-6 py-2 font-display font-semibold uppercase text-ink">View test ticket (PDF)</a>
        {!testNoticeOpen && <button type="button" onClick={() => setTestNoticeOpen(true)} className="ml-3 text-sm text-mute underline underline-offset-4">Show test notice</button>}
      </div>
      {testNoticeOpen && (
        <dialog open aria-labelledby="test-ticket-title" aria-modal="true" className="fixed inset-0 z-50 m-0 flex h-full w-full max-w-none items-center justify-center border-0 bg-black/80 p-4 text-bone backdrop:bg-black/80">
          <section className="w-full max-w-lg rounded-2xl border border-flame/40 bg-panel p-6 shadow-2xl sm:p-8">
            <p className="font-display text-xs uppercase tracking-[0.2em] text-flame">Preview only · No payment taken</p>
            <h2 id="test-ticket-title" className="mt-3 text-3xl">Local test ticket ready</h2>
            <div className="mt-5 space-y-4 leading-7 text-bone/75">
              <p>Local test mode: enter your details above to preview the ticket. No M-Pesa prompt or charge will happen, and this test ticket is not valid for entry.</p>
              <p className="rounded-xl border border-white/10 bg-white/[0.04] p-4 text-bone">Local test checkout complete. No payment was made. This preview is not valid for event entry.</p>
            </div>
            <p className="mt-4 text-sm text-mute">Order {order} · {email}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href={`/api/orders/${order}/tickets?key=${key.current}`} className="inline-flex min-h-11 items-center rounded-full bg-flame px-6 font-display font-semibold uppercase text-ink">View test ticket (PDF)</a>
              <button type="button" autoFocus onClick={() => setTestNoticeOpen(false)} className="min-h-11 rounded-full border border-white/20 px-6 transition hover:border-white/50">Close</button>
            </div>
          </section>
        </dialog>
      )}
    </>);
  if (step === "failed") return (
    <div className="mt-6 space-y-3" role="alert"><p className="text-flame">{msg}</p><button onClick={retry} className="rounded-full border border-white/30 px-6 py-2">Try again</button></div>);

  const input = "glass w-full rounded-lg px-3 py-2";
  return (
    <form onSubmit={pay} className="mt-6 space-y-3">
      <label className="block text-sm text-mute">Ticket type
        <select value={waveId} onChange={(e) => { setWaveId(e.target.value); setQty(1); }} className={input}>
          {open.map((w) => <option key={w.id} value={w.id}>{w.name} · KES {w.price.toLocaleString()}</option>)}</select></label>
      <label className="block text-sm text-mute">Number of tickets
        <input type="number" min={1} max={max} value={qty} onChange={(e) => setQty(Math.max(1, Math.min(max, Number(e.target.value) || 1)))} className={input} /></label>
      <p className="flex justify-between border-y border-line py-3">Total<b className="text-flame">KES {((wave?.price ?? 0) * qty).toLocaleString()}</b></p>
      <input name="name" required placeholder="Your full name" autoComplete="name" className={input} />
      <input name="email" type="email" required placeholder="Email for your tickets" autoComplete="email" className={input} />
      <input name="phone" required placeholder="M-Pesa number, e.g. 0712345678" inputMode="tel" autoComplete="tel" className={input} />
      {qty > 1 && <details className="text-sm text-mute"><summary className="cursor-pointer">Add a name for each ticket (optional)</summary>
        <div className="mt-2 space-y-2">{Array.from({ length: qty }, (_, i) => <input key={i} placeholder={`Ticket ${i + 1} holder`} value={names[i] ?? ""} onChange={(e) => { const n = [...names]; n[i] = e.target.value; setNames(n); }} className={input} />)}</div></details>}
      {msg && <p role="alert" className="text-flame">{msg}</p>}
      {process.env.NODE_ENV === "development" ? (
        <button type="button" disabled={busy} onClick={(event) => {
            const form = event.currentTarget.form;
            if (form?.reportValidity()) void checkout(form, true);
          }} className="w-full rounded-full bg-flame py-3 font-display font-semibold uppercase text-ink disabled:cursor-wait disabled:opacity-60">
            {busy ? "Preparing test ticket…" : "Preview ticket · no charge"}
          </button>
      ) : (
        <button disabled={busy} className="w-full rounded-full bg-flame py-3 font-display font-semibold uppercase text-ink disabled:cursor-wait disabled:opacity-60">{busy ? "Sending M-Pesa prompt…" : "Pay now"}</button>
      )}
    </form>
  );
}
