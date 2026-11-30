"use client";

import { useState } from "react";

export function AdminChangePassword() {
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsError(false);
    const form = event.currentTarget;
    const data = new FormData(form);
    const newPassword = String(data.get("newPassword"));
    if (newPassword !== String(data.get("confirmPassword"))) {
      setIsError(true);
      setMessage("New passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/admin/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: data.get("currentPassword"),
          newPassword,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        setIsError(true);
        setMessage(result.error ?? "Could not update password. Please try again.");
        return;
      }
      form.reset();
      setMessage("Password updated successfully.");
    } catch {
      setIsError(true);
      setMessage("We couldn’t connect. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  const input = "glass w-full rounded-xl px-4 py-3 placeholder:text-mute";
  return (
    <section aria-labelledby="change-password-title" className="mt-12 max-w-2xl rounded-2xl border border-white/10 bg-panel p-6 sm:p-8">
      <p className="font-display text-xs uppercase tracking-[0.2em] text-flame">Account security</p>
      <h2 id="change-password-title" className="mt-3 text-2xl">Change admin password</h2>
      <p className="mt-3 text-sm leading-6 text-mute">Enter your current password, then choose a new password of at least 12 characters.</p>
      <form onSubmit={submit} className="mt-6 grid gap-4">
        <label className="grid gap-1.5 text-sm text-mute">Current password
          <input name="currentPassword" type="password" autoComplete="current-password" required maxLength={72} className={input} />
        </label>
        <label className="grid gap-1.5 text-sm text-mute">New password
          <input name="newPassword" type="password" autoComplete="new-password" required minLength={12} maxLength={72} className={input} />
        </label>
        <label className="grid gap-1.5 text-sm text-mute">Confirm new password
          <input name="confirmPassword" type="password" autoComplete="new-password" required minLength={12} maxLength={72} className={input} />
        </label>
        {message && <p role={isError ? "alert" : "status"} className={isError ? "text-sm text-flame" : "text-sm text-green-400"}>{message}</p>}
        <button disabled={busy} className="w-fit rounded-full bg-flame px-6 py-3 font-display text-sm font-semibold uppercase text-ink disabled:cursor-wait disabled:opacity-60">
          {busy ? "Updating…" : "Update password"}
        </button>
      </form>
    </section>
  );
}
