import Link from "next/link";
import { Faq, HeroTitle, Newsletter } from "@/components/client";
import { faqs } from "@/lib/placeholder";
import { db } from "@/lib/db";
import { fmtDate } from "@/lib/time";

const brand = "Silent turnup";
const experiences = [
  { number: "01", title: "Game nights", description: "Board games, console battles and a little friendly competition. Bring your crew or find one here.", accent: "from-[#ff6a2b]/20" },
  { number: "02", title: "Trivia & socials", description: "Put your team's random knowledge to work, meet new people and make an ordinary night a story.", accent: "from-[#e8bd78]/20" },
  { number: "03", title: "Themed parties", description: "A change of scene, a good soundtrack and an excuse to dress up. We bring people together.", accent: "from-[#a278e8]/20" },
];
const steps = [
  { number: "01", title: "Find your night", description: "See the date, venue, ticket options and what to expect before you book." },
  { number: "02", title: "Book in a few taps", description: "Choose your tickets and approve the M-Pesa prompt. No guest account or sign-up needed." },
  { number: "03", title: "Show up & enjoy", description: "Your confirmed ticket and its own QR code arrive by email. Bring it along for check-in." },
];

export const dynamic = "force-dynamic";
export default async function Home() {
  const upcoming = await db.event.findMany({
    where: { status: "PUBLISHED", startsAt: { gt: new Date() } },
    orderBy: { startsAt: "asc" },
    take: 3,
    include: { waves: { select: { price: true } } },
  });

  return (
    <main>
      <header className="absolute inset-x-0 top-0 z-20 mx-auto flex max-w-7xl items-center justify-between p-6">
        <Link href="/" className="font-display text-xl font-bold uppercase">{brand}</Link>
        <nav aria-label="Main navigation" className="flex items-center gap-6 text-sm">
          <Link href="/events" className="hidden sm:inline">Events</Link>
          <a href="#about" className="hidden sm:inline">About</a>
          <a href="#faq" className="hidden sm:inline">FAQ</a>
          <Link href="/login" className="rounded-full border border-white/30 px-4 py-1.5 transition hover:border-flame hover:text-flame">Admin sign in</Link>
        </nav>
      </header>

      <section className="relative flex min-h-[92svh] items-end overflow-hidden bg-cover bg-center" style={{ backgroundImage: "url('/back2.png')" }}>
        <div aria-hidden className="absolute right-[-8%] top-[15%] h-[min(70vw,650px)] w-[min(70vw,650px)] rounded-full border border-white/10">
          <div className="absolute inset-[8%] rounded-full border border-white/10" />
          <div className="absolute inset-[20%] rounded-full border border-flame/20" />
          <div className="absolute left-[18%] top-[20%] h-3 w-3 rounded-full bg-flame shadow-[0_0_40px_12px_rgba(255,106,43,0.3)]" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/20 to-ink/10" />
        <div className="hero-content relative mx-auto w-full max-w-7xl">
          <p className="mb-6 font-display text-xs uppercase tracking-[0.3em] text-flame">Nairobi • Nights worth getting out for</p>
          <HeroTitle lines={["Good nights", "start together."]} />
          <p className="mt-7 max-w-xl text-lg leading-8 text-bone/75">Game nights, socials and parties made for good company. Find your next plan, book in a few taps, and leave the details to us.</p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link href="/events" className="rounded-full bg-flame px-8 py-3.5 font-display font-semibold uppercase text-ink transition hover:bg-bone">Explore events</Link>
            <a href="#about" className="px-4 py-3 text-sm text-bone/70 transition hover:text-bone">Get to know us <span aria-hidden>↓</span></a>
          </div>
          <div className="mt-16 flex flex-wrap gap-x-8 gap-y-3 border-t border-white/15 pt-5 text-xs uppercase tracking-[0.18em] text-bone/50">
            <span>Good people</span><span aria-hidden>✳</span><span>Great games</span><span aria-hidden>✳</span><span>Zero awkward plans</span>
          </div>
        </div>
      </section>

      <section id="about" className="mx-auto grid max-w-7xl gap-8 px-6 py-24 md:grid-cols-[0.8fr_1.2fr] md:items-center md:gap-12 md:py-32">
        <video
          className="aspect-[4/3] w-full rounded-2xl border border-white/10 bg-panel object-cover"
          src="/silent2.mp4"
          controls
          playsInline
          preload="metadata"
          aria-label="Silent Turn Up event video"
        />
        <div>
          <p className="mb-5 font-display text-sm uppercase tracking-[0.24em] text-flame">A little more life, offline</p>
          <h2 className="max-w-3xl text-4xl leading-tight sm:text-6xl">The best plans have one thing in common.</h2>
          <p className="mt-7 max-w-2xl text-lg leading-8 text-mute">They bring people together. We make it easier to say yes to a game night, meet someone new, or turn “we should do something” into an actual plan. Come with friends or arrive solo — there’s room for you either way.</p>
        </div>
      </section>

      <section className="relative isolate overflow-hidden border-y border-white/10 bg-cover bg-center" style={{ backgroundImage: "url('/silent3.png')" }}>
        <div aria-hidden className="absolute inset-0 -z-10 bg-ink/75" />
        <div className="mx-auto max-w-4xl px-6 py-20 text-center md:py-28">
          <p className="mb-5 font-display text-xs uppercase tracking-[0.24em] text-flame">Time well spent starts here</p>
          <h2 className="text-4xl leading-tight sm:text-6xl">Less planning in the group chat. More living in the moment.</h2>
          <p className="mx-auto mt-7 max-w-2xl text-lg leading-8 text-bone/65">From interactive game nights and trivia to karaoke and silent-headphone socials, find a Nairobi experience worth stepping out for. Pick a date, bring your people (or come meet some), and let the night unfold.</p>
          <Link href="/events" className="mt-8 inline-flex rounded-full border border-white/25 px-6 py-3 font-display text-sm uppercase transition hover:border-flame hover:text-flame">Find your next night <span aria-hidden className="ml-2">↗</span></Link>
        </div>
      </section>

      <section id="events" className="border-y border-line bg-panel/50">
        <div className="mx-auto max-w-7xl px-6 py-20 md:py-24">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="mb-4 font-display text-xs uppercase tracking-[0.24em] text-flame">Make a plan</p>
              <h2 className="text-4xl sm:text-6xl">What’s coming up</h2>
            </div>
            <Link href="/events" className="text-sm underline decoration-flame underline-offset-4 transition hover:text-flame">View all events <span aria-hidden>↗</span></Link>
          </div>
          {upcoming.length === 0 ? (
            <div className="grid gap-8 rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.06] to-transparent p-8 sm:p-12 md:grid-cols-[1fr_auto] md:items-center">
              <div>
                <p className="font-display text-xs uppercase tracking-[0.22em] text-flame">The next good night is in the works</p>
                <h3 className="mt-4 max-w-2xl text-3xl sm:text-4xl">Our calendar is taking a breather. Your inbox doesn’t have to.</h3>
                <p className="mt-4 max-w-xl leading-7 text-mute">Join the list and we’ll let you know when the next event is announced. No noise — just the occasional good plan.</p>
              </div>
              <Link href="#newsletter" className="w-fit rounded-full border border-white/25 px-6 py-3 font-display text-sm uppercase transition hover:border-flame hover:text-flame">Get event updates <span aria-hidden>↓</span></Link>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-3">
              {upcoming.map((event) => (
                <Link key={event.id} href={`/events/${event.slug}`} className="group overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] transition hover:-translate-y-1 hover:border-flame/50">
                  <div className="aspect-[4/3] bg-gradient-to-br from-[#2a1a12] via-panel to-ink bg-cover bg-center" style={event.posterUrl ? { backgroundImage: `url(${event.posterUrl})` } : undefined} />
                  <div className="p-6">
                    <p className="text-sm text-mute">{fmtDate(event.startsAt)} <span aria-hidden>·</span> {event.location}</p>
                    <h3 className="mt-3 text-2xl">{event.name}</h3>
                    <p className="mt-5 flex items-baseline justify-between">
                      <b className="text-flame">{event.waves.length ? `From KES ${Math.min(...event.waves.map((wave) => wave.price)).toLocaleString()}` : "Tickets soon"}</b>
                      <span className="text-sm underline decoration-flame underline-offset-4 group-hover:text-flame">Explore <span aria-hidden>↗</span></span>
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-24 md:py-32">
        <div className="mb-12 max-w-2xl">
          <p className="mb-4 font-display text-xs uppercase tracking-[0.24em] text-flame">Pick your kind of fun</p>
          <h2 className="text-4xl sm:text-6xl">Experiences made for good company.</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {experiences.map((experience) => (
            <article key={experience.number} className={`group relative min-h-72 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br ${experience.accent} to-panel p-7 transition hover:border-white/25`}>
              <span className="font-display text-sm tracking-[0.2em] text-flame">{experience.number}</span>
              <div className="absolute right-6 top-6 text-5xl text-white/10 transition group-hover:rotate-12 group-hover:text-white/20" aria-hidden>✳</div>
              <div className="absolute inset-x-7 bottom-7">
                <h3 className="text-2xl">{experience.title}</h3>
                <p className="mt-4 max-w-sm leading-7 text-bone/65">{experience.description}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-[#eee9e1] text-ink">
        <div className="mx-auto max-w-7xl px-6 py-20 md:py-24">
          <div className="mb-12 max-w-2xl">
            <p className="mb-4 font-display text-xs uppercase tracking-[0.24em] text-[#c54d1c]">Simple from the first tap</p>
            <h2 className="text-4xl sm:text-6xl">Clear details. Easy booking. See you there.</h2>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {steps.map((step) => (
              <article key={step.number} className="border-t border-ink/20 pt-5">
                <p className="font-display text-sm text-[#c54d1c]">{step.number}</p>
                <h3 className="mt-8 text-2xl">{step.title}</h3>
                <p className="mt-4 max-w-sm leading-7 text-ink/65">{step.description}</p>
              </article>
            ))}
          </div>
          <p className="mt-10 border-t border-ink/15 pt-5 text-sm leading-6 text-ink/60">Guest tickets are sent by email after payment confirmation. There’s no customer login area to set up or check before the event.</p>
        </div>
      </section>

      <section id="faq" className="mx-auto max-w-3xl px-6 py-24 md:py-32">
        <p className="mb-4 font-display text-xs uppercase tracking-[0.24em] text-flame">Good question</p>
        <h2 className="mb-8 text-4xl sm:text-6xl">Before you head out</h2>
        <Faq items={faqs} />
      </section>

      <section id="newsletter" className="relative overflow-hidden border-y border-white/10 bg-gradient-to-br from-[#321a10] via-panel to-ink">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 py-20 md:grid-cols-2 md:items-center md:py-24">
          <div>
            <p className="mb-4 font-display text-xs uppercase tracking-[0.24em] text-flame">A good plan, now and then</p>
            <h2 className="max-w-xl text-4xl sm:text-6xl">Be first to hear about the next one.</h2>
            <p className="mt-5 max-w-lg leading-7 text-bone/65">New events, ticket drops and the occasional excuse to get everyone together. Straight to your inbox.</p>
          </div>
          <div className="md:justify-self-end">
            <Newsletter />
            <p className="mt-3 text-xs text-bone/45">Only event updates. Unsubscribe whenever you like.</p>
          </div>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-8 px-6 py-10 text-sm text-mute">
          <div><p className="font-display text-lg font-bold uppercase text-bone">{brand}</p><p className="mt-1">Nairobi, Kenya · Made for getting together.</p></div>
          <nav aria-label="Footer navigation" className="flex flex-wrap gap-6">
            <Link href="/events" className="transition hover:text-bone">Events</Link>
            <Link href="/login" className="transition hover:text-bone">Admin sign in</Link>
            <a href="#faq" className="transition hover:text-bone">FAQs</a>
            <a href="#newsletter" className="transition hover:text-bone">Get updates</a>
          </nav>
        </div>
        <p className="select-none overflow-hidden whitespace-nowrap px-6 font-display text-[16vw] font-bold uppercase leading-none text-white/[0.04]" aria-hidden>{brand}</p>
      </footer>
    </main>
  );
}
