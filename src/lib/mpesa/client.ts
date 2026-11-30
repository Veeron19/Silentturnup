// Server-only Daraja client. Credentials come from environment variables and never reach the browser.
export class MpesaError extends Error {}
const env = (k: string) => { const v = process.env[k]; if (!v) throw new MpesaError(`${k} is not set`); return v; };
const base = () => (process.env.MPESA_ENV === "production" ? "https://api.safaricom.co.ke" : "https://sandbox.safaricom.co.ke");
let cached: { v: string; exp: number } | null = null;

async function token() {
  if (cached && cached.exp > Date.now() + 30_000) return cached.v;
  const auth = Buffer.from(`${env("MPESA_CONSUMER_KEY")}:${env("MPESA_CONSUMER_SECRET")}`).toString("base64");
  const r = await fetch(`${base()}/oauth/v1/generate?grant_type=client_credentials`, { headers: { Authorization: `Basic ${auth}` }, cache: "no-store" });
  if (!r.ok) throw new MpesaError("Could not authenticate with M-Pesa.");
  const j = await r.json();
  cached = { v: j.access_token, exp: Date.now() + (Number(j.expires_in) || 3599) * 1000 };
  return cached.v;
}
// Daraja timestamps use East Africa Time: YYYYMMDDHHmmss
const stamp = () => new Date(Date.now() + 3 * 3600_000).toISOString().replace(/[-:T]/g, "").slice(0, 14);
const password = (ts: string) => Buffer.from(`${env("MPESA_SHORTCODE")}${env("MPESA_PASSKEY")}${ts}`).toString("base64");

async function post(path: string, body: object) {
  const r = await fetch(`${base()}${path}`, { method: "POST", cache: "no-store", headers: { Authorization: `Bearer ${await token()}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { ok: r.ok, json: (await r.json().catch(() => ({}))) as Record<string, string> };
}

export async function stkPush(i: { phone: string; amount: number; reference: string }) {
  const ts = stamp();
  const { ok, json } = await post("/mpesa/stkpush/v1/processrequest", {
    BusinessShortCode: env("MPESA_SHORTCODE"), Password: password(ts), Timestamp: ts,
    TransactionType: process.env.MPESA_TXN_TYPE ?? "CustomerPayBillOnline", Amount: i.amount, PartyA: i.phone,
    PartyB: process.env.MPESA_PARTYB || env("MPESA_SHORTCODE"), PhoneNumber: i.phone,
    CallBackURL: `${env("APP_URL")}/api/payments/mpesa/callback/${env("MPESA_CALLBACK_SECRET")}`,
    AccountReference: i.reference.slice(0, 12), TransactionDesc: "Event ticket",
  });
  if (!ok || json.ResponseCode !== "0" || !json.CheckoutRequestID) throw new MpesaError(json.errorMessage || json.CustomerMessage || "M-Pesa could not start the payment.");
  return { merchantRequestId: json.MerchantRequestID, checkoutRequestId: json.CheckoutRequestID };
}

export type QueryResult = { state: "success" | "failed" | "pending"; code?: number; desc?: string };
/** Asks Safaricom directly (authenticated, using our shortcode) what happened to a request. */
export async function stkQuery(checkoutRequestId: string): Promise<QueryResult> {
  const ts = stamp();
  const { ok, json } = await post("/mpesa/stkpushquery/v1/query", { BusinessShortCode: env("MPESA_SHORTCODE"), Password: password(ts), Timestamp: ts, CheckoutRequestID: checkoutRequestId });
  if (!ok) { if (json.errorCode === "500.001.1001") return { state: "pending" }; throw new MpesaError(json.errorMessage || "M-Pesa query failed."); }
  if (json.ResultCode === undefined) return { state: "pending" };
  const code = Number(json.ResultCode);
  return code === 0 ? { state: "success", code, desc: json.ResultDesc } : { state: "failed", code, desc: json.ResultDesc };
}
