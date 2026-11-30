import { describe, expect, it } from "vitest";
process.env.TICKET_HMAC_SECRET = "unit-test-secret-0123456789";
import { qrPayload, parseQrPayload, randomSuffix } from "../src/lib/tickets/generate";
import { normalizeKePhone } from "../src/lib/mpesa/phone";
import { parseCallback } from "../src/lib/mpesa/callback";

describe("tickets", () => {
  it("QR payloads verify and cannot be tampered with", () => {
    const p = qrPayload("abc-123");
    expect(parseQrPayload(p)).toEqual({ ticketId: "abc-123" });
    expect(parseQrPayload(p.replace("abc-123", "abc-124"))).toBeNull();
    expect(parseQrPayload("T1.abc-123.AAAAAAAAAAAAAAAAAAAAAA")).toBeNull();
    expect(parseQrPayload("garbage")).toBeNull();
  });
  it("different tickets get different QR payloads", () => expect(qrPayload("a")).not.toBe(qrPayload("b")));
  it("reference suffixes are unique-looking and well formed", () => {
    const s = new Set(Array.from({ length: 5000 }, () => randomSuffix()));
    expect(s.size).toBe(5000);
    for (const x of s) expect(x).toMatch(/^[A-HJKMNP-TV-Z2-9]{8}$/);
  });
});
describe("mpesa helpers", () => {
  it("normalises Kenyan numbers", () => {
    for (const n of ["0712345678", "+254712345678", "254712345678", "712345678", "0112345678"]) expect(normalizeKePhone(n)).toMatch(/^254[17]\d{8}$/);
    expect(normalizeKePhone("12345")).toBeNull(); expect(normalizeKePhone("0612345678")).toBeNull();
  });
  it("parses a success callback", () => {
    const cb = parseCallback({ Body: { stkCallback: { MerchantRequestID: "m", CheckoutRequestID: "c", ResultCode: 0, ResultDesc: "ok",
      CallbackMetadata: { Item: [{ Name: "Amount", Value: 1500 }, { Name: "MpesaReceiptNumber", Value: "QWE123" }, { Name: "PhoneNumber", Value: 254712345678 }] } } } });
    expect(cb).toMatchObject({ checkoutRequestId: "c", resultCode: 0, amount: 1500, receipt: "QWE123" });
  });
  it("parses a cancelled callback and rejects junk", () => {
    expect(parseCallback({ Body: { stkCallback: { MerchantRequestID: "m", CheckoutRequestID: "c", ResultCode: 1032, ResultDesc: "cancelled" } } })?.resultCode).toBe(1032);
    expect(parseCallback({})).toBeNull(); expect(parseCallback(null)).toBeNull();
  });
});
