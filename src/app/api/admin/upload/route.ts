import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { apiGuard } from "@/lib/auth/guard";

// Returns a short-lived signature so the browser uploads straight to Cloudinary.
// The API secret never leaves the server.
export async function POST() {
  const g = await apiGuard("events:write"); if ("error" in g) return g.error;
  const { CLOUDINARY_CLOUD_NAME: cloudName, CLOUDINARY_API_KEY: apiKey, CLOUDINARY_API_SECRET: secret } = process.env;
  if (!cloudName || !apiKey || !secret) return NextResponse.json({ error: "Cloudinary is not configured." }, { status: 500 });
  const timestamp = Math.floor(Date.now() / 1000), folder = "events";
  const signature = cloudinary.utils.api_sign_request({ folder, timestamp }, secret);
  return NextResponse.json({ cloudName, apiKey, timestamp, folder, signature });
}
