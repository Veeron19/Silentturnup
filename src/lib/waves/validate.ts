import { z } from "zod";
import { WAVE_ORDER } from "./resolver";
const iso = z.string().datetime({ offset: true });
export const waveInput = z.object({
  key: z.enum(["EARLY_BIRD", "SECOND_WAVE", "THIRD_WAVE"]),
  name: z.string().trim().min(2).max(60),
  price: z.number().int().min(1).max(1_000_000),
  quantity: z.number().int().min(1).max(100_000),
  opensAt: iso, closesAt: iso,
  maxPerCustomer: z.number().int().min(1).max(50),
  promoText: z.string().trim().max(200).nullable().optional(),
  openNextOnSellout: z.boolean(), rolloverUnsold: z.boolean(),
});
export const wavesBody = z.object({ waves: z.array(waveInput).min(1).max(3) });
type W = z.infer<typeof waveInput>;

/** Returns an error message, or null when the configuration is valid. */
export function validateWaves(waves: W[], eventCapacity: number, eventStartsAt: Date): string | null {
  const s = [...waves].sort((a, b) => WAVE_ORDER[a.key] - WAVE_ORDER[b.key]);
  if (new Set(s.map((w) => w.key)).size !== s.length) return "Each wave can only be configured once.";
  for (let i = 0; i < s.length; i++) {
    const w = s[i], o = new Date(w.opensAt), c = new Date(w.closesAt);
    if (c <= o) return `${w.name}: closing time must be after opening time.`;
    if (c > eventStartsAt) return `${w.name}: sales cannot close after the event starts.`;
    if (i > 0 && o < new Date(s[i - 1].closesAt)) return `${w.name}: must open after ${s[i - 1].name} closes.`;
  }
  const total = s.reduce((n, w) => n + w.quantity, 0);
  if (total > eventCapacity) return `Wave quantities add up to ${total}, above the event capacity of ${eventCapacity}.`;
  return null;
}
