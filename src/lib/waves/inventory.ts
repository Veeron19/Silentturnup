import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
type Tx = Prisma.TransactionClient;
const NEXT: Record<string, string | null> = { EARLY_BIRD: "SECOND_WAVE", SECOND_WAVE: "THIRD_WAVE", THIRD_WAVE: null };

/** Release a PENDING order's reserved stock. Safe to call twice: only the first call changes anything. */
export async function releaseReservation(tx: Tx, orderId: string, to: "FAILED" | "CANCELLED" | "EXPIRED") {
  const o = await tx.order.findUnique({ where: { id: orderId }, select: { waveId: true, quantity: true } });
  if (!o) return false;
  const r = await tx.order.updateMany({ where: { id: orderId, status: "PENDING" }, data: { status: to } });
  if (r.count === 0) return false;
  const n = await tx.$executeRaw`UPDATE "TicketInventory" SET reserved = reserved - ${o.quantity} WHERE "waveId" = ${o.waveId} AND reserved >= ${o.quantity}`;
  if (n === 0) throw new Error("Inventory drift while releasing reservation " + orderId);
  return true;
}

/** Turn a reservation into a permanent sale (called only after verified payment). Idempotent. */
export async function confirmReservation(tx: Tx, orderId: string) {
  const o = await tx.order.findUnique({ where: { id: orderId }, select: { waveId: true, quantity: true } });
  if (!o) return false;
  const r = await tx.order.updateMany({ where: { id: orderId, status: "PENDING" }, data: { status: "PAID" } });
  if (r.count === 0) return false;
  const n = await tx.$executeRaw`UPDATE "TicketInventory" SET reserved = reserved - ${o.quantity}, sold = sold + ${o.quantity} WHERE "waveId" = ${o.waveId} AND reserved >= ${o.quantity}`;
  if (n === 0) throw new Error("Inventory drift while confirming order " + orderId);
  return true;
}

/** Expire unpaid reservations. Payments still waiting are marked TIMEOUT; Phase 8 reconciliation re-checks them with Safaricom. */
export async function releaseExpired(eventId?: string) {
  const stale = await db.order.findMany({ where: { status: "PENDING", reservedUntil: { lt: new Date() }, ...(eventId && { eventId }) }, select: { id: true }, take: 500 });
  let released = 0;
  for (const { id } of stale) {
    await db.$transaction(async (tx) => {
      if (await releaseReservation(tx, id, "EXPIRED")) {
        released++;
        await tx.payment.updateMany({ where: { orderId: id, status: { in: ["INITIATED", "PENDING"] } }, data: { status: "TIMEOUT" } });
      }
    });
  }
  return released;
}

/** Move unsold tickets of a closed wave into the next wave (when the admin enabled rollover). Runs at most once per wave. */
export async function applyRollovers(eventId?: string) {
  const now = new Date();
  const closed = await db.ticketWave.findMany({ where: { rolloverUnsold: true, rolledOver: false, closesAt: { lte: now }, ...(eventId && { eventId }) }, include: { inventory: true } });
  let moved = 0;
  for (const w of closed) {
    const nextKey = NEXT[w.key]; if (!nextKey || !w.inventory) continue;
    await db.$transaction(async (tx) => {
      const next = await tx.ticketWave.findFirst({ where: { eventId: w.eventId, key: nextKey as never } });
      if (!next || next.closesAt <= now) return;
      const { total, sold } = w.inventory!, unsold = total - sold;
      // Guarded: only succeeds if nothing is reserved and the numbers are unchanged since we read them.
      const n = await tx.$executeRaw`UPDATE "TicketInventory" SET total = sold WHERE "waveId" = ${w.id} AND reserved = 0 AND total = ${total} AND sold = ${sold}`;
      if (n === 0) return; // pending reservations still draining; a later run retries
      if (unsold > 0) await tx.$executeRaw`UPDATE "TicketInventory" SET total = total + ${unsold} WHERE "waveId" = ${next.id}`;
      await tx.ticketWave.update({ where: { id: w.id }, data: { rolledOver: true } });
      moved += unsold;
    });
  }
  return moved;
}
