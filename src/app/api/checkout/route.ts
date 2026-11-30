import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { startCheckout, CheckoutError } from "@/lib/payments/checkout";
import { ReserveError } from "@/lib/waves/reserve";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { checkoutInput } from "@/lib/payments/checkout-input";

export async function POST(req: Request) {
  const p = checkoutInput.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0].message }, { status: 400 });
  if (!rateLimit(`co:ip:${clientIp(req)}`, 10, 10 * 60_000) || !rateLimit(`co:ph:${p.data.buyer.phone}`, 5, 10 * 60_000))
    return NextResponse.json({ error: "Too many attempts. Please wait a few minutes." }, { status: 429 });
  try {
    const session = await auth();
    const { order } = await startCheckout({ ...p.data, userId: session?.user?.id ?? null });
    return NextResponse.json({ orderNumber: order.orderNumber, total: order.totalAmount, status: order.status === "PAID" ? "PAID" : "WAITING" });
  } catch (e) {
    if (e instanceof ReserveError) return NextResponse.json({ error: e.message, code: e.code }, { status: e.status });
    if (e instanceof CheckoutError) return NextResponse.json({ error: e.message }, { status: 502 });
    console.error("checkout failed", e);
    return NextResponse.json({ error: "Something went wrong. You have not been charged." }, { status: 500 });
  }
}
