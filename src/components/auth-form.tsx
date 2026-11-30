"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";

export function AuthForm() {
  const router = useRouter();
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(""); setBusy(true);
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    try {
      const result = await signIn("credentials", {
        email: f.email,
        password: f.password,
        redirect: false,
        redirectTo: "/admin",
      });
      if (result?.error) {
        setError("Invalid administrator credentials.");
        return;
      }
      router.replace("/admin");
      router.refresh();
    } catch {
      setError("We couldn’t connect. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }
  const input = "glass w-full rounded-xl px-4 py-3 placeholder:text-mute";
  return (
    <main className="mx-auto flex min-h-svh max-w-sm flex-col justify-center gap-5 px-6">
      <p className="font-display text-xs uppercase tracking-[0.22em] text-flame">Administrator access</p>
      <h1 className="text-4xl">Admin sign in</h1>
      <p className="text-sm leading-6 text-mute">This sign-in is for authorized administrators only. Event tickets are delivered by email; guest accounts are not available.</p>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm text-mute">Email<input name="email" type="email" required maxLength={200} autoComplete="email" className={input} /></label>
        <label className="flex flex-col gap-1 text-sm text-mute">Password<input name="password" type="password" required minLength={1} maxLength={72}
          autoComplete="current-password" className={input} />
        </label>
        {error && <p role="alert" className="text-sm text-flame">{error}</p>}
        <button disabled={busy} className="rounded-full bg-flame py-3 font-display font-semibold uppercase text-ink disabled:cursor-wait disabled:opacity-60">
          {busy ? "Please wait…" : "Sign in to dashboard"}
        </button>
      </form>
    </main>
  );
}
