import Link from "next/link";
import { signOut } from "@/lib/auth";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <Link href="/admin" className="font-display font-bold uppercase">Event Group <span className="text-flame">Admin</span></Link>
          <nav aria-label="Admin navigation" className="flex items-center gap-5 text-sm">
            <Link href="/admin" className="text-mute transition hover:text-bone">Dashboard</Link>
            <Link href="/admin/events" className="text-mute transition hover:text-bone">Events</Link>
            <Link href="/" className="hidden text-mute transition hover:text-bone sm:inline">View site</Link>
            <form action={async () => {
              "use server";
              await signOut({ redirectTo: "/login" });
            }}>
              <button type="submit" className="rounded-full border border-white/20 px-4 py-2 transition hover:border-flame hover:text-flame">Sign out</button>
            </form>
          </nav>
        </div>
      </header>
      {children}
    </>
  );
}
