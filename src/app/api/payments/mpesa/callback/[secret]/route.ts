import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { handleCallback } from "@/lib/payments/finalize";
export const dynamic = "force-dynamic";

const ack = () => NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
export async function POST(req: Request, { params }: { params: Promise<{ secret: string }> }) {
  const want = process.env.MPESA_CALLBACK_SECRET ?? "", got = (await params).secret;
  if (want.length < 16 || got.length !== want.length || !timingSafeEqual(Buffer.from(got), Buffer.from(want)))
    return new NextResponse(null, { status: 404 }); // the URL secret is the first gate; payment matching + STK Query are the real checks
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? null;
  const allow = (process.env.MPESA_CALLBACK_IPS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (allow.length && (!ip || !allow.includes(ip))) return new NextResponse(null, { status: 403 });
  try { await handleCallback(await req.text(), ip); } catch (e) { console.error("callback error", e); } // reconciliation recovers anything missed
  return ack();
}
