// Kenya has no daylight saving, so East Africa Time is a fixed UTC+3.
export const eatInputToIso = (v: string) => (v.length === 16 ? `${v}:00+03:00` : v);
export const isoToEatInput = (iso: string | Date) => new Date(new Date(iso).getTime() + 3 * 3600_000).toISOString().slice(0, 16);
export const fmtDate = (d: Date | string) =>
  new Intl.DateTimeFormat("en-KE", { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Africa/Nairobi" }).format(new Date(d));
