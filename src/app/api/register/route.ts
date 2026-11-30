import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({ error: "Guest registration is disabled. Tickets are delivered by email." }, { status: 403 });
}
