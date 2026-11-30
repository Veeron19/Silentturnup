import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { checkoutInput } from "@/lib/payments/checkout-input";
import { startTestCheckout } from "@/lib/payments/test-checkout";
import { ReserveError } from "@/lib/waves/reserve";

export async function POST(req: Request) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Test checkout is only available in local development." }, { status: 404 });
  }

  const parsed = checkoutInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  if (!rateLimit(`demo-co:ip:${clientIp(req)}`, 10, 10 * 60_000)) {
    return NextResponse.json({ error: "Too many test checkouts. Please wait a few minutes." }, { status: 429 });
  }

  try {
    const session = await auth();
    const order = await startTestCheckout({ ...parsed.data, userId: session?.user?.id ?? null });
    return NextResponse.json({
      orderNumber: order.orderNumber,
      total: order.totalAmount,
      status: "TEST_PAID",
      message: "Local test checkout complete. No payment was made.",
    });
  } catch (error) {
    if (error instanceof ReserveError) {
      return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
    }
    console.error("test checkout failed", error);
    return NextResponse.json({ error: "Could not create the local test ticket." }, { status: 500 });
  }
}
