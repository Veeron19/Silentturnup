import { db } from "@/lib/db";
import { resolveWaves } from "./resolver";
export async function getWaveState(eventId: string) {
  const waves = await db.ticketWave.findMany({ where: { eventId }, include: { inventory: true } });
  return resolveWaves(waves.filter((w) => w.inventory).map((w) => ({ ...w, total: w.inventory!.total, sold: w.inventory!.sold, reserved: w.inventory!.reserved })), new Date());
}
