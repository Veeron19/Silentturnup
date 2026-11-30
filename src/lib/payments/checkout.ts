import { db } from "@/lib/db";
import { reserveTickets, type ReserveInput } from "@/lib/waves/reserve";
import { releaseReservation } from "@/lib/waves/inventory";
import { stkPush } from "@/lib/mpesa/client";

export class CheckoutError extends Error {}

/** Reserve stock, record the payment attempt, then ask Safaricom to prompt the customer. Safe to retry with the same key. */
export async function startCheckout(input: ReserveInput) {
  const order = await reserveTickets(input);
  if (order.status !== "PENDING") return { order, payment: null };
  const existing = await db.payment.findFirst({ where: { orderId: order.id }, orderBy: { createdAt: "desc" } });
  if (existing && ["INITIATED", "PENDING", "SUCCESS"].includes(existing.status)) return { order, payment: existing };
  let pay = await db.payment.create({ data: { orderId: order.id, phone: input.buyer.phone, amount: order.totalAmount, status: "INITIATED" } }); // recorded BEFORE calling Safaricom
  try {
    const r = await stkPush({ phone: input.buyer.phone, amount: order.totalAmount, reference: order.orderNumber.replace("ORD-", "") });
    pay = await db.payment.update({ where: { id: pay.id }, data: { status: "PENDING", merchantRequestId: r.merchantRequestId, checkoutRequestId: r.checkoutRequestId } });
  } catch (e) {
    await db.$transaction(async (tx) => {
      await tx.payment.update({ where: { id: pay.id }, data: { status: "FAILED", resultDesc: (e as Error).message.slice(0, 250) } });
      await releaseReservation(tx, order.id, "FAILED");
    });
    throw new CheckoutError("We could not send the M-Pesa prompt. Check the phone number and try again.");
  }
  return { order, payment: pay };
}
