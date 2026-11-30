import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { reconcileByQuery } from "@/lib/payments/finalize";
import { friendlyFailure } from "@/lib/mpesa/phone";
import { rateLimit } from "@/lib/rate-limit";
import { sameKey } from "@/lib/orders/access";
export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ orderNumber: string }> }) {
  const key = new URL(req.url).searchParams.get("key") ?? "";
  const load = async () => db.order.findUnique({ where: { orderNumber: (await params).orderNumber }, include: { payments: { orderBy: { createdAt: "desc" }, take: 1 } } });
  let order = await load();
  if (!order || !sameKey(order.idempotencyKey, key)) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  const pay = order.payments[0];
  // If the callback has not arrived after 15s, ask Safaricom directly instead of waiting.
  if (order.status === "PENDING" && pay?.status === "PENDING" && Date.now() - pay.createdAt.getTime() > 15_000 && rateLimit(`rq:${pay.id}`, 1, 8_000)) {
    await reconcileByQuery(pay.id).catch(() => {}); order = (await load())!;
  }
  const out = (status: string, message: string, extra = {}) => NextResponse.json({ status, message, ...extra }, { headers: { "Cache-Control": "no-store" } });
  switch (order.status) {
    case "PAID": return out("PAID", "Payment successful. Your tickets are ready.", { ticketCount: order.quantity });
    case "TEST_PAID": return out("TEST_PAID", "Local test checkout complete. No payment was made. Your preview tickets are ready.", { ticketCount: order.quantity });
    case "PENDING": return out("WAITING", "Waiting for M-Pesa confirmation. Please complete the payment on your phone.");
    case "FAILED": case "CANCELLED": return out("FAILED", friendlyFailure(order.payments[0]?.resultCode, order.payments[0]?.resultDesc));
    case "EXPIRED": return out("EXPIRED", "The reservation expired. If money left your M-Pesa, contact us with order " + order.orderNumber + ".");
    default: return out("REVIEW", `We received your payment but could not allocate tickets automatically. We will refund or resolve it. Quote order ${order.orderNumber}.`);
  }
}
