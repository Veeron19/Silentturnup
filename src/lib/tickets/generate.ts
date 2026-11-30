import { createHmac, randomBytes, randomUUID, createHash, timingSafeEqual } from "crypto";
import type { Prisma } from "@prisma/client";

const ALPHABET = "ABCDEFGHJKMNPQRSTVWXYZ23456789"; // 30 symbols, no 0/O/1/I/L
const WAVE_CODE: Record<string, string> = { EARLY_BIRD: "EB", SECOND_WAVE: "SW", THIRD_WAVE: "TW" };

/** Unbiased random string (rejection sampling), 30^8 ~ 6.5e11 combinations. */
export function randomSuffix(n = 8) {
  let out = "";
  while (out.length < n) for (const b of randomBytes(n * 2)) { if (b < 240 && out.length < n) out += ALPHABET[b % 30]; }
  return out;
}
const secret = () => { const s = process.env.TICKET_HMAC_SECRET; if (!s || s.length < 16) throw new Error("TICKET_HMAC_SECRET must be set (16+ chars)."); return s; };

// The QR carries "T1.<ticketId>.<signature>". The signature is an HMAC only this server can make, so QR codes
// cannot be forged or guessed, and they can be regenerated later (resend, account page) without storing the secret part.
const sign = (id: string) => createHmac("sha256", secret()).update(id).digest("base64url").slice(0, 22);
export const qrPayload = (ticketId: string) => `T1.${ticketId}.${sign(ticketId)}`;
export function parseQrPayload(s: string): { ticketId: string } | null {
  const [v, id, sig, extra] = s.trim().split(".");
  if (v !== "T1" || !id || !sig || extra !== undefined) return null;
  const want = Buffer.from(sign(id)), got = Buffer.from(sig);
  return want.length === got.length && timingSafeEqual(want, got) ? { ticketId: id } : null;
}
export const hashPayload = (p: string) => createHash("sha256").update(p).digest("hex");

/** Creates exactly one ticket per order item that lacks one. Call only inside the transaction that confirmed payment. */
export async function issueTickets(tx: Prisma.TransactionClient, orderId: string) {
  const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { event: true, wave: true, items: { include: { ticket: true } } } });
  const todo = order.items.filter((i) => !i.ticket);
  const prefix = `${order.event.refPrefix}-${WAVE_CODE[order.wave.key]}-${order.event.startsAt.getUTCFullYear()}`;
  let refs: string[] = [];
  for (let attempt = 0; attempt < 5; attempt++) {
    refs = todo.map(() => `${prefix}-${randomSuffix()}`);
    if (!(await tx.ticket.findFirst({ where: { reference: { in: refs } } })) && new Set(refs).size === refs.length) break;
    if (attempt === 4) throw new Error("Could not generate unique ticket references.");
  }
  for (const [n, item] of todo.entries()) {
    const id = randomUUID();
    await tx.ticket.create({ data: { id, reference: refs[n], qrTokenHash: hashPayload(qrPayload(id)), orderItemId: item.id,
      eventId: order.eventId, waveId: order.waveId, holderName: item.attendeeName } });
  }
  const count = await tx.ticket.count({ where: { orderItem: { orderId } } });
  if (count !== order.quantity) throw new Error(`Ticket count ${count} does not match purchased quantity ${order.quantity}.`);
}
