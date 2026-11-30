// Needs a real, empty PostgreSQL database. Run: RUN_DB_TESTS=1 npm test
import { afterAll, describe, expect, it } from "vitest";
import { db } from "../src/lib/db";
import { reserveTickets } from "../src/lib/waves/reserve";
import { releaseExpired } from "../src/lib/waves/inventory";

describe.skipIf(!process.env.RUN_DB_TESTS)("reservations", () => {
  const slug = "test-" + Date.now();
  afterAll(async () => { await db.order.deleteMany({ where: { event: { slug } } }); await db.event.deleteMany({ where: { slug } }); await db.$disconnect(); });
  async function setup(qty: number) {
    const ev = await db.event.create({ data: { slug: slug + Math.random(), name: "T", description: "test event", location: "X", startsAt: new Date(Date.now() + 30 * 864e5), capacity: 100, status: "PUBLISHED" } });
    const w = await db.ticketWave.create({ data: { eventId: ev.id, key: "EARLY_BIRD", name: "Early Bird", price: 500, quantity: qty, opensAt: new Date(Date.now() - 36e5), closesAt: new Date(Date.now() + 864e5), maxPerCustomer: 5, inventory: { create: { total: qty } } } });
    return { ev, w };
  }
  const buyer = (n: number) => ({ name: "B" + n, email: `b${n}@x.com`, phone: `07000000${String(n).padStart(2, "0")}` });

  it("20 simultaneous buyers, 5 tickets: exactly 5 succeed and totals are right", async () => {
    const { ev, w } = await setup(5);
    const res = await Promise.allSettled(Array.from({ length: 20 }, (_, n) => reserveTickets({ eventId: ev.id, waveId: w.id, quantity: 1, buyer: buyer(n), idempotencyKey: `k${ev.id}${n}` })));
    expect(res.filter((r) => r.status === "fulfilled")).toHaveLength(5);
    const inv = await db.ticketInventory.findUniqueOrThrow({ where: { waveId: w.id } });
    expect(inv.reserved).toBe(5);
  });
  it("total = price x quantity and one item per ticket", async () => {
    const { ev, w } = await setup(10);
    const o = await reserveTickets({ eventId: ev.id, waveId: w.id, quantity: 3, buyer: buyer(1), idempotencyKey: "k" + ev.id });
    expect(o.totalAmount).toBe(1500); expect(o.items).toHaveLength(3);
  });
  it("same idempotency key returns the same order and reserves once", async () => {
    const { ev, w } = await setup(10);
    const a = await reserveTickets({ eventId: ev.id, waveId: w.id, quantity: 2, buyer: buyer(2), idempotencyKey: "same" + ev.id });
    const b = await reserveTickets({ eventId: ev.id, waveId: w.id, quantity: 2, buyer: buyer(2), idempotencyKey: "same" + ev.id });
    expect(b.id).toBe(a.id);
    expect((await db.ticketInventory.findUniqueOrThrow({ where: { waveId: w.id } })).reserved).toBe(2);
  });
  it("expired reservations are released", async () => {
    const { ev, w } = await setup(5);
    const o = await reserveTickets({ eventId: ev.id, waveId: w.id, quantity: 5, buyer: buyer(3), idempotencyKey: "exp" + ev.id });
    await db.order.update({ where: { id: o.id }, data: { reservedUntil: new Date(Date.now() - 1000) } });
    await releaseExpired(ev.id);
    expect((await db.ticketInventory.findUniqueOrThrow({ where: { waveId: w.id } })).reserved).toBe(0);
  });
});
