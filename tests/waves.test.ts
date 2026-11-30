import { describe, expect, it } from "vitest";
import { resolveWaves, type WaveRow } from "../src/lib/waves/resolver";
import { validateWaves } from "../src/lib/waves/validate";

const d = (s: string) => new Date(`2026-12-${s}:00Z`);
const mk = (key: string, o: string, c: string, over: Partial<WaveRow> = {}): WaveRow => ({ id: key, key, name: key, price: 500, opensAt: d(o), closesAt: d(c),
  maxPerCustomer: 5, promoText: null, openNextOnSellout: true, total: 10, sold: 0, reserved: 0, ...over });
const set = (a = {}, b = {}, c = {}) => [mk("EARLY_BIRD", "01T00:00", "05T00:00", a), mk("SECOND_WAVE", "05T00:00", "10T00:00", b), mk("THIRD_WAVE", "10T00:00", "15T00:00", c)];
const st = (rows: WaveRow[], now: string) => resolveWaves(rows, d(now)).waves.map((w) => w.status);

describe("wave resolver", () => {
  it("opens waves in order by the clock", () => {
    expect(st(set(), "01T00:00")).toEqual(["OPEN", "UPCOMING", "UPCOMING"]); // opening instant is inclusive
    expect(st(set(), "05T00:00")).toEqual(["CLOSED", "OPEN", "UPCOMING"]); // hand-over at the exact closing instant
    expect(st(set(), "02T00:00")).toEqual(["OPEN", "UPCOMING", "UPCOMING"]);
    expect(st(set(), "06T00:00")).toEqual(["CLOSED", "OPEN", "UPCOMING"]);
    expect(st(set(), "11T00:00")).toEqual(["CLOSED", "CLOSED", "OPEN"]);
    expect(st(set(), "16T00:00")).toEqual(["CLOSED", "CLOSED", "CLOSED"]);
  });
  it("opens the next wave early on sellout when enabled", () => {
    expect(st(set({ sold: 10 }), "02T00:00")).toEqual(["SOLD_OUT", "OPEN", "UPCOMING"]);
  });
  it("keeps the next wave waiting when early opening is disabled", () => {
    expect(st(set({ sold: 10, openNextOnSellout: false }), "02T00:00")).toEqual(["SOLD_OUT", "UPCOMING", "UPCOMING"]);
  });
  it("unpaid holds do not trigger early opening", () => {
    expect(st(set({ reserved: 10 }), "02T00:00")).toEqual(["SOLD_OUT", "UPCOMING", "UPCOMING"]);
  });
  it("never reports a closed wave as open even with stock left", () => {
    expect(st(set(), "05T00:00")[0]).toBe("CLOSED");
  });
  it("reports availability net of holds", () => {
    expect(resolveWaves(set({ sold: 3, reserved: 2 }), d("02T00:00")).waves[0].available).toBe(5);
  });
});
describe("wave validation", () => {
  const w = (key: "EARLY_BIRD" | "SECOND_WAVE", o: string, c: string, q = 10) => ({ key, name: key, price: 500, quantity: q, opensAt: `2026-12-${o}T00:00:00+03:00`, closesAt: `2026-12-${c}T00:00:00+03:00`, maxPerCustomer: 5, openNextOnSellout: true, rolloverUnsold: false });
  const start = new Date("2026-12-20T00:00:00+03:00");
  it("accepts sequential waves", () => expect(validateWaves([w("EARLY_BIRD", "01", "05"), w("SECOND_WAVE", "05", "10")], 100, start)).toBeNull());
  it("rejects overlap", () => expect(validateWaves([w("EARLY_BIRD", "01", "06"), w("SECOND_WAVE", "05", "10")], 100, start)).toMatch(/must open after/));
  it("rejects over capacity", () => expect(validateWaves([w("EARLY_BIRD", "01", "05", 60), w("SECOND_WAVE", "05", "10", 60)], 100, start)).toMatch(/capacity/));
  it("rejects sales running past event start", () => expect(validateWaves([w("EARLY_BIRD", "01", "25")], 100, start)).toMatch(/after the event starts/));
});
