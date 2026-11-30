import { timingSafeEqual } from "crypto";
/** Constant-time comparison for the per-checkout secret that lets a guest view their own order. */
export const sameKey = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
