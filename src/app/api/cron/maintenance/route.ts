import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { releaseExpired, applyRollovers } from "@/lib/waves/inventory";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET ?? "";
  const given = req.headers.get("authorization") ?? "", want = `Bearer ${secret}`;
  if (!secret || given.length !== want.length || !timingSafeEqual(Buffer.from(given), Buffer.from(want)))
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const released = await releaseExpired(), rolledOver = await applyRollovers();
  return NextResponse.json({ released, rolledOver });
}
