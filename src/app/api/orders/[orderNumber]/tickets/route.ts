import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { buildOrderPdf } from "@/lib/tickets/pdf";
import { sameKey } from "@/lib/orders/access";

export async function GET(req: Request, { params }: { params: Promise<{ orderNumber: string }> }) {
  const key = new URL(req.url).searchParams.get("key") ?? "";
  const order = await db.order.findUnique({ where: { orderNumber: (await params).orderNumber } });
  if (!order || !sameKey(order.idempotencyKey, key) || !["PAID", "TEST_PAID"].includes(order.status)) return NextResponse.json({ error: "Tickets not available." }, { status: 404 });
  const pdf = await buildOrderPdf(order.id);
  return new Response(Buffer.from(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="tickets-${order.orderNumber}.pdf"`, "Cache-Control": "private, no-store" } });
}
