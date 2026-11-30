// Needs an empty PostgreSQL database: RUN_DB_TESTS=1 npm test
import { afterAll, describe, expect, it, vi } from "vitest";
process.env.TICKET_HMAC_SECRET = "unit-test-secret-0123456789";
vi.mock("../src/lib/mpesa/client", () => ({ stkQuery: vi.fn(async () => ({ state: "success" })), stkPush: vi.fn() }));
import { db } from "../src/lib/db";
import { reserveTickets } from "../src/lib/waves/reserve";
import { handleCallback } from "../src/lib/payments/finalize";
import { releaseExpired } from "../src/lib/waves/inventory";

const cbBody = (checkout: string, code: number, amount = 1500, receipt = "R" + Math.random().toString(36).slice(2, 10).toUpperCase()) =>
  JSON.stringify({ Body: { stkCallback: { MerchantRequestID: "m" + checkout, CheckoutRequestID: checkout, ResultCode: code, ResultDesc: code ? "failed" : "ok",
    ...(code === 0 && { CallbackMetadata: { Item: [{ Name: "Amount", Value: amount }, { Name: "MpesaReceiptNumber", Value: receipt }] } }) } } });

describe.skipIf(!process.env.RUN_DB_TESTS)("payments", () => {
  const evIds: string[] = [];
  afterAll(async () => { for (const id of evIds) { await db.paymentCallback.deleteMany({ where: { payment: { order: { eventId: id } } } }); await db.refund.deleteMany({ where: { order: { eventId: id } } }); await db.emailNotification.deleteMany({ where: { order: { eventId: id } } }); await db.payment.deleteMany({ where: { order: { eventId: id } } }); await db.ticket.deleteMany({ where: { eventId: id } }); await db.orderItem.deleteMany({ where: { order: { eventId: id } } }); await db.order.deleteMany({ where: { eventId: id } }); await db.event.delete({ where: { id } }); } await db.$disconnect(); });

  async function scenario(qty = 3) {
    const ev = await db.event.create({ data: { slug: "p-" + Math.random().toString(36).slice(2), name: "Test", description: "test event", location: "X", startsAt: new Date(Date.now() + 30 * 864e5), capacity: 100, status: "PUBLISHED" } });
    evIds.push(ev.id);
    const w = await db.ticketWave.create({ data: { eventId: ev.id, key: "EARLY_BIRD", name: "Early Bird", price: 500, quantity: 10, opensAt: new Date(Date.now() - 36e5), closesAt: new Date(Date.now() + 864e5), maxPerCustomer: 5, inventory: { create: { total: 10 } } } });
    const order = await reserveTickets({ eventId: ev.id, waveId: w.id, quantity: qty, buyer: { name: "A", email: "a@x.com", phone: "254712345678" }, idempotencyKey: "key-" + ev.id + "-padding" });
    const checkout = "ws_CO_" + order.id;
    const pay = await db.payment.create({ data: { orderId: order.id, phone: "254712345678", amount: order.totalAmount, status: "PENDING", checkoutRequestId: checkout, merchantRequestId: "m" + checkout } });
    return { ev, w, order, pay, checkout };
  }
  const inv = (waveId: string) => db.ticketInventory.findUniqueOrThrow({ where: { waveId } });

  it("success: exactly 3 unique tickets for 3 paid, stock moves reserved -> sold", async () => {
    const s = await scenario(3);
    await handleCallback(cbBody(s.checkout, 0, 1500), "1.1.1.1");
    const t = await db.ticket.findMany({ where: { orderItem: { orderId: s.order.id } } });
    expect(t).toHaveLength(3);
    expect(new Set(t.map((x) => x.reference)).size).toBe(3); expect(new Set(t.map((x) => x.qrTokenHash)).size).toBe(3);
    expect(await inv(s.w.id)).toMatchObject({ reserved: 0, sold: 3 });
    expect((await db.order.findUniqueOrThrow({ where: { id: s.order.id } })).status).toBe("PAID");
  });
  it("duplicate and replayed callbacks never create extra tickets", async () => {
    const s = await scenario(2);
    const body = cbBody(s.checkout, 0, 1000, "SAMEREC1");
    await handleCallback(body, null); await handleCallback(body, null);              // identical replay
    await handleCallback(cbBody(s.checkout, 0, 1000, "SAMEREC1" ), null);             // same data, new delivery
    expect(await db.ticket.count({ where: { orderItem: { orderId: s.order.id } } })).toBe(2);
    expect(await db.emailNotification.count({ where: { orderId: s.order.id, type: "TICKETS" } })).toBe(1);
    expect(await inv(s.w.id)).toMatchObject({ reserved: 0, sold: 2 });
  });
  it("failed or cancelled payment: no tickets, stock released", async () => {
    const s = await scenario(2);
    await handleCallback(cbBody(s.checkout, 1032), null);
    expect(await db.ticket.count({ where: { eventId: s.ev.id } })).toBe(0);
    expect(await inv(s.w.id)).toMatchObject({ reserved: 0, sold: 0 });
    expect((await db.payment.findUniqueOrThrow({ where: { id: s.pay.id } })).status).toBe("CANCELLED");
  });
  it("a failure callback cannot undo a confirmed payment", async () => {
    const s = await scenario(1);
    await handleCallback(cbBody(s.checkout, 0, 500), null); await handleCallback(cbBody(s.checkout, 1, 0, "x"), null);
    expect(await db.ticket.count({ where: { eventId: s.ev.id } })).toBe(1);
  });
  it("wrong amount: no tickets, flagged for review", async () => {
    const s = await scenario(3);
    await handleCallback(cbBody(s.checkout, 0, 1), null);
    expect(await db.ticket.count({ where: { eventId: s.ev.id } })).toBe(0);
    expect((await db.payment.findUniqueOrThrow({ where: { id: s.pay.id } })).status).toBe("MANUAL_REVIEW");
  });
  it("late payment after expiry: no tickets, no oversell, refund requested", async () => {
    const s = await scenario(3);
    await db.order.update({ where: { id: s.order.id }, data: { reservedUntil: new Date(Date.now() - 1000) } });
    await releaseExpired(s.ev.id);
    await handleCallback(cbBody(s.checkout, 0, 1500), null);
    expect(await db.ticket.count({ where: { eventId: s.ev.id } })).toBe(0);
    expect(await inv(s.w.id)).toMatchObject({ reserved: 0, sold: 0 });
    expect(await db.refund.count({ where: { orderId: s.order.id } })).toBe(1);
    expect((await db.payment.findUniqueOrThrow({ where: { id: s.pay.id } })).status).toBe("MANUAL_REVIEW");
  });
  it("unknown checkout id is logged and ignored", async () => {
    expect(await handleCallback(cbBody("ws_CO_nope", 0), null)).toBe("unknown_payment");
  });
});
