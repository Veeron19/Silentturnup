import { randomBytes } from "crypto";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { resolveWaves } from "./resolver";
import { applyRollovers, releaseExpired } from "./inventory";

export class ReserveError extends Error {
  constructor(public code: string, message: string, public status = 409) { super(message); }
}
export type ReserveInput = {
  eventId: string; waveId: string; quantity: number;
  buyer: { name: string; email: string; phone: string };
  attendeeNames?: string[]; userId?: string | null; idempotencyKey: string;
};

/** Atomically holds tickets and creates a PENDING order. Price is always read from the database, never the client. */
export async function reserveTickets(i: ReserveInput) {
  const existing = await db.order.findUnique({ where: { idempotencyKey: i.idempotencyKey }, include: { items: true } });
  if (existing) return existing;
  await releaseExpired(i.eventId);   // lazy cleanup: correctness never waits on the cron job
  await applyRollovers(i.eventId);
  const minutes = Number(process.env.RESERVATION_MINUTES ?? 10);
  const email = i.buyer.email.trim().toLowerCase();
  try {
    return await db.$transaction(async (tx) => {
      const now = new Date();
      const ev = await tx.event.findUnique({ where: { id: i.eventId }, include: { waves: { include: { inventory: true } } } });
      if (!ev || ev.status !== "PUBLISHED") throw new ReserveError("EVENT_UNAVAILABLE", "This event is not on sale.", 404);
      if (ev.startsAt <= now) throw new ReserveError("EVENT_STARTED", "This event has already started.");
      const rows = ev.waves.filter((w) => w.inventory).map((w) => ({ ...w, total: w.inventory!.total, sold: w.inventory!.sold, reserved: w.inventory!.reserved }));
      const w = resolveWaves(rows, now).waves.find((x) => x.id === i.waveId);
      if (!w) throw new ReserveError("WAVE_NOT_FOUND", "That ticket type does not exist.", 404);
      if (w.status !== "OPEN") throw new ReserveError("WAVE_" + w.status, w.reason);
      if (!Number.isInteger(i.quantity) || i.quantity < 1 || i.quantity > w.maxPerCustomer)
        throw new ReserveError("BAD_QUANTITY", `You can buy 1 to ${w.maxPerCustomer} tickets in this wave.`, 400);
      const prior = await tx.order.aggregate({ _sum: { quantity: true }, where: { waveId: w.id, AND: [
        { OR: [{ buyerEmail: email }, { buyerPhone: i.buyer.phone }] },
        { OR: [{ status: { in: ["PAID", "TEST_PAID"] } }, { status: "PENDING", reservedUntil: { gt: now } }] }] } });
      if ((prior._sum.quantity ?? 0) + i.quantity > w.maxPerCustomer)
        throw new ReserveError("LIMIT_REACHED", `The limit is ${w.maxPerCustomer} tickets per person in this wave.`);
      // The one atomic step that prevents overselling: the WHERE clause fails if stock ran out meanwhile.
      const n = await tx.$executeRaw`UPDATE "TicketInventory" SET reserved = reserved + ${i.quantity} WHERE "waveId" = ${w.id} AND reserved + sold + ${i.quantity} <= total`;
      if (n === 0) throw new ReserveError("SOLD_OUT", "Not enough tickets left in this wave.");
      const names = Array.from({ length: i.quantity }, (_, k) => i.attendeeNames?.[k]?.trim() || i.buyer.name);
      return tx.order.create({
        data: { orderNumber: "ORD-" + randomBytes(5).toString("hex").toUpperCase(), eventId: ev.id, waveId: w.id, userId: i.userId ?? null,
          buyerName: i.buyer.name, buyerEmail: email, buyerPhone: i.buyer.phone, quantity: i.quantity,
          unitPrice: w.price, totalAmount: w.price * i.quantity, status: "PENDING",
          reservedUntil: new Date(now.getTime() + minutes * 60_000), idempotencyKey: i.idempotencyKey,
          items: { create: names.map((attendeeName) => ({ attendeeName })) } },
        include: { items: true },
      });
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      const o = await db.order.findUnique({ where: { idempotencyKey: i.idempotencyKey }, include: { items: true } });
      if (o) return o;
    }
    throw e;
  }
}
