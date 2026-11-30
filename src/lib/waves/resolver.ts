// Pure and time-injected: wave status is computed from the clock and inventory, never stored.
// Correctness therefore does not depend on a background job having run.
export const WAVE_ORDER: Record<string, number> = { EARLY_BIRD: 0, SECOND_WAVE: 1, THIRD_WAVE: 2 };
export type WaveStatus = "UPCOMING" | "OPEN" | "CLOSED" | "SOLD_OUT";
export type WaveRow = {
  id: string; key: string; name: string; price: number; opensAt: Date; closesAt: Date;
  maxPerCustomer: number; promoText: string | null; openNextOnSellout: boolean;
  total: number; sold: number; reserved: number;
};
export type ResolvedWave<T extends WaveRow> = T & { status: WaveStatus; available: number; reason: string };

export function resolveWaves<T extends WaveRow>(rows: T[], now: Date) {
  const sorted = [...rows].sort((a, b) => WAVE_ORDER[a.key] - WAVE_ORDER[b.key]);
  const waves = sorted.map((w, i): ResolvedWave<T> => {
    const available = Math.max(0, w.total - w.sold - w.reserved);
    const prev = sorted[i - 1];
    // Early opening is triggered only by CONFIRMED sales (sold), not unpaid reservations, so it cannot flap.
    const prevSoldOut = !!prev && prev.openNextOnSellout && prev.total > 0 && prev.sold >= prev.total;
    const opened = now >= w.opensAt || prevSoldOut;
    let status: WaveStatus, reason: string;
    if (now >= w.closesAt) { status = "CLOSED"; reason = "This wave has closed."; }
    else if (!opened) { status = "UPCOMING"; reason = `This wave opens ${w.opensAt.toISOString()}.`; }
    else if (available === 0) { status = "SOLD_OUT"; reason = w.sold >= w.total ? "This wave is sold out." : "All remaining tickets are being held for pending payments. Try again in a few minutes."; }
    else { status = "OPEN"; reason = "On sale."; }
    return { ...w, status, available, reason };
  });
  return { waves, active: waves.find((w) => w.status === "OPEN") ?? null };
}
