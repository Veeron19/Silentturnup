/** Accepts 07xx, 01xx, 7xx, 2547xx, +2547xx. Returns 2547XXXXXXXX / 2541XXXXXXXX or null. */
export function normalizeKePhone(input: string): string | null {
  const m = input.replace(/[\s\-()]/g, "").match(/^(?:\+?254|0)?([71]\d{8})$/);
  return m ? `254${m[1]}` : null;
}
const FRIENDLY: Record<number, string> = {
  1: "Your M-Pesa balance is too low for this payment.", 1032: "You cancelled the payment on your phone.",
  1037: "The payment prompt timed out before you entered your PIN.", 2001: "The M-Pesa PIN entered was wrong.",
};
export const friendlyFailure = (code: number | null | undefined, desc?: string | null) => (code != null && FRIENDLY[code]) || desc || "The payment was not completed.";
