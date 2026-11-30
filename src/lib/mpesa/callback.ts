export type ParsedCallback = { merchantRequestId: string; checkoutRequestId: string; resultCode: number; resultDesc: string; amount: number | null; receipt: string | null; phone: string | null };
/** Defensive parser for Daraja's STK callback shape. Returns null for anything that does not look right. */
export function parseCallback(body: unknown): ParsedCallback | null {
  const s = (body as { Body?: { stkCallback?: Record<string, unknown> } } | null)?.Body?.stkCallback;
  if (!s || typeof s.CheckoutRequestID !== "string" || typeof s.MerchantRequestID !== "string" || s.ResultCode === undefined) return null;
  const items = ((s.CallbackMetadata as { Item?: { Name: string; Value?: unknown }[] } | undefined)?.Item) ?? [];
  const get = (n: string) => items.find((i) => i.Name === n)?.Value;
  const amount = get("Amount"), receipt = get("MpesaReceiptNumber"), phone = get("PhoneNumber");
  return { merchantRequestId: s.MerchantRequestID, checkoutRequestId: s.CheckoutRequestID, resultCode: Number(s.ResultCode), resultDesc: String(s.ResultDesc ?? ""),
    amount: amount != null ? Number(amount) : null, receipt: receipt != null ? String(receipt) : null, phone: phone != null ? String(phone) : null };
}
