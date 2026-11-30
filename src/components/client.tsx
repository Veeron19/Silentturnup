"use client";
import { useState } from "react";
import { motion } from "framer-motion";

export function HeroTitle({ lines }: { lines: string[] }) {
  return (
    <h1 className="hero-title">
      {lines.map((l, i) => (
        <motion.span key={l} className="block" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.15 * i, duration: 0.7, ease: "easeOut" }}>{l}</motion.span>
      ))}
    </h1>
  );
}

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="divide-y divide-line border-y border-line">
      {items.map((it, i) => (
        <div key={it.q}>
          <button className="flex w-full items-center justify-between py-5 text-left font-display text-lg uppercase"
            aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
            {it.q}<span className="text-flame">{open === i ? "−" : "+"}</span>
          </button>
          {open === i && <p className="pb-5 max-w-prose leading-7 text-mute">{it.a}</p>}
        </div>
      ))}
    </div>
  );
}

export function Newsletter() {
  const [state, setState] = useState<"idle" | "loading" | "done" | string>("idle");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = new FormData(e.currentTarget).get("email");
    setState("loading");
    const r = await fetch("/api/newsletter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
    setState(r.ok ? "done" : (await r.json()).error);
  }
  if (state === "done") return <p className="script text-4xl">You are on the list.</p>;
  return (
    <form onSubmit={submit} className="flex w-full max-w-md gap-2">
      <input name="email" type="email" required placeholder="you@email.com" aria-label="Email address"
        className="glass min-w-0 flex-1 rounded-full px-5 py-3 placeholder:text-mute" />
      <button disabled={state === "loading"} className="rounded-full bg-flame px-6 py-3 font-display font-semibold uppercase text-ink">Subscribe</button>
      {state !== "idle" && state !== "loading" && <p role="alert" className="sr-only">{state}</p>}
    </form>
  );
}
