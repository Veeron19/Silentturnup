import { createHash } from "crypto";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { confirmReservation, releaseReservation } from "@/lib/waves/inventory";
import { issueTickets } from "@/lib/tickets/generate";
import { stkQuery } from "@/lib/mpesa/client";
import { parseCallback } from "@/lib/mpesa/callback";
import { friendlyFailure } from "@/lib/mpesa/phone";

const OPEN_STATES = ["INITIATED", "PENDING", "TIMEOUT"] as const;
type Outcome = "issued" | "already" | "review";

/**
 * The ONLY place a payment becomes SUCCESS and tickets are created. One transaction:
 *  claim payment (only one caller can win) -> move reserved stock to sold -> create tickets -> queue the email.
 * If stock is no longer held (late payment, duplicate payment) nothing is issued: it goes to manual review with a refund request.
 */
export async function finalizeSuccess(paymentId: string, info: { receipt?: string | null; amount?: number | null; viaQuery: boolean }): Promise<Outcome> {
  try {
    return await db.$transaction(async (tx) => {
      const pay = await tx.payment.findUniqueOrThrow({ where: { id: paymentId }, include: { order: true } });
      if (pay.status === "SUCCESS") {
        if (info.receipt && !pay.mpesaReceipt) await tx.payment.update({ where: { id: pay.id }, data: { mpesaReceipt: info.receipt } });
        return "already";
      }
      if (info.amount != null && info.amount !== pay.order.totalAmount) {
        await tx.payment.update({ where: { id: pay.id }, data: { status: "MANUAL_REVIEW", resultDesc: `Amount mismatch: paid ${info.amount}, expected ${pay.order.totalAmount}`, mpesaReceipt: info.receipt ?? null } });
        await tx.order.updateMany({ where: { id: pay.orderId, status: "PENDING" }, data: { status: "NEEDS_REVIEW" } });
        return "review";
      }
      const claim = await tx.payment.updateMany({ where: { id: paymentId, status: { in: [...OPEN_STATES] } }, data: { status: "SUCCESS", mpesaReceipt: info.receipt ?? null, resultCode: 0, resultDesc: "Success", verifiedViaQuery: info.viaQuery } });
      if (claim.count === 0) return "already";
      if (await confirmReservation(tx, pay.orderId)) {
        await issueTickets(tx, pay.orderId);
        await tx.emailNotification.create({ data: { orderId: pay.orderId, to: pay.order.buyerEmail, type: "TICKETS" } }); // outbox: sent by Phase 9
        return "issued";
      }
      const fresh = await tx.order.findUniqueOrThrow({ where: { id: pay.orderId } });
      await tx.payment.update({ where: { id: pay.id }, data: { status: "MANUAL_REVIEW" } });
      if (["EXPIRED", "FAILED", "CANCELLED"].includes(fresh.status)) await tx.order.update({ where: { id: fresh.id }, data: { status: "NEEDS_REVIEW" } });
      await tx.refund.create({ data: { orderId: fresh.id, paymentId: pay.id, amount: pay.amount,
        reason: fresh.status === "PAID" ? "Duplicate payment for an order that was already paid." : "Payment received after the ticket reservation expired." } });
      return "review";
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") { // same M-Pesa receipt already used by another payment
      await db.payment.update({ where: { id: paymentId }, data: { status: "MANUAL_REVIEW", resultDesc: "Duplicate M-Pesa receipt number." } }).catch(() => {});
      return "review";
    }
    throw e;
  }
}

export async function finalizeFailure(paymentId: string, code: number, desc: string) {
  await db.$transaction(async (tx) => {
    const status = code === 1032 ? "CANCELLED" : "FAILED";
    const r = await tx.payment.updateMany({ where: { id: paymentId, status: { in: [...OPEN_STATES] } }, data: { status, resultCode: code, resultDesc: friendlyFailure(code, desc) } });
    if (r.count === 0) return; // already settled; a success is never downgraded
    const pay = await tx.payment.findUniqueOrThrow({ where: { id: paymentId }, include: { order: true } });
    if (await releaseReservation(tx, pay.orderId, status))
      await tx.emailNotification.create({ data: { orderId: pay.orderId, to: pay.order.buyerEmail, type: "PAYMENT_FAILED" } });
  });
}

/** Handles one raw Daraja callback. Never throws on bad input: callers always acknowledge Safaricom. */
export async function handleCallback(raw: string, ip: string | null) {
  let body: unknown = null;
  try { body = JSON.parse(raw); } catch { /* stored as invalid below */ }
  const cb = parseCallback(body);
  let row;
  try {
    row = await db.paymentCallback.create({ data: { payload: (body ?? { raw: raw.slice(0, 2000) }) as Prisma.InputJsonValue, payloadHash: createHash("sha256").update(raw).digest("hex"), sourceIp: ip, checkoutRequestId: cb?.checkoutRequestId } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return "duplicate"; // replayed callback
    throw e;
  }
  const done = (outcome: string, paymentId?: string) => db.paymentCallback.update({ where: { id: row.id }, data: { outcome, processed: outcome !== "unverified", paymentId } }).then(() => outcome);
  if (!cb) return done("invalid");
  const pay = await db.payment.findUnique({ where: { checkoutRequestId: cb.checkoutRequestId } });
  if (!pay) return done("unknown_payment");
  if (cb.resultCode !== 0) { await finalizeFailure(pay.id, cb.resultCode, cb.resultDesc); return done("failed", pay.id); }
  // A callback is only a claim. Confirm with Safaricom directly before issuing anything.
  const q = await stkQuery(cb.checkoutRequestId).catch(() => ({ state: "pending" as const }));
  if (q.state === "failed") return done("query_disagrees", pay.id);
  if (q.state === "pending") return done("unverified", pay.id); // reconcileByQuery will retry
  return done(await finalizeSuccess(pay.id, { receipt: cb.receipt, amount: cb.amount, viaQuery: false }), pay.id);
}

/** Settles a payment by asking Safaricom. Used by status polling and the reconciliation job (callback missing or delayed). */
export async function reconcileByQuery(paymentId: string) {
  const pay = await db.payment.findUnique({ where: { id: paymentId } });
  if (!pay?.checkoutRequestId || !(OPEN_STATES as readonly string[]).includes(pay.status)) return "skipped";
  const q = await stkQuery(pay.checkoutRequestId);
  if (q.state === "pending") return "pending";
  if (q.state === "failed") { await finalizeFailure(pay.id, q.code ?? -1, q.desc ?? ""); return "failed"; }
  const stored = await db.paymentCallback.findFirst({ where: { checkoutRequestId: pay.checkoutRequestId }, orderBy: { receivedAt: "desc" } });
  const cb = stored ? parseCallback(stored.payload) : null;
  return finalizeSuccess(pay.id, { receipt: cb?.resultCode === 0 ? cb.receipt : null, amount: cb?.resultCode === 0 ? cb.amount : null, viaQuery: true });
}
