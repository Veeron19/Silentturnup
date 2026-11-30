import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import QRCode from "qrcode";
import { db } from "@/lib/db";
import { qrPayload } from "./generate";

const safe = (s: string) => s.replace(/[^\x20-\x7E\u00A0-\u00FF]/g, "?"); // built-in PDF fonts only cover Latin-1
const when = (d: Date) => new Intl.DateTimeFormat("en-KE", { dateStyle: "full", timeStyle: "short", timeZone: "Africa/Nairobi" }).format(d);
function fit(text: string, font: PDFFont, size: number, max: number) { while (size > 9 && font.widthOfTextAtSize(text, size) > max) size -= 1; return size; }

/** One PDF per order, one page per ticket, each with its own QR code. */
export async function buildOrderPdf(orderId: string) {
  const order = await db.order.findUniqueOrThrow({ where: { id: orderId }, include: { event: true, wave: true, items: { include: { ticket: true } } } });
  const pdf = await PDFDocument.create();
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold), reg = await pdf.embedFont(StandardFonts.Helvetica);
  const white = rgb(0.93, 0.91, 0.88), mute = rgb(0.55, 0.54, 0.52), flame = rgb(1, 0.416, 0.169);
  for (const t of order.items.map((i) => i.ticket).filter((t): t is NonNullable<typeof t> => !!t)) {
    const p = pdf.addPage([600, 260]);
    p.drawRectangle({ x: 0, y: 0, width: 600, height: 260, color: rgb(0.04, 0.04, 0.04) });
    p.drawRectangle({ x: 0, y: 0, width: 10, height: 260, color: flame });
    const name = safe(order.event.name.toUpperCase());
    p.drawText(name, { x: 34, y: 205, font: bold, size: fit(name, bold, 26, 350), color: white });
    p.drawText(safe(order.wave.name.toUpperCase()), { x: 34, y: 180, font: bold, size: 12, color: flame });
    const testOrder = order.status === "TEST_PAID";
    const rows: [string, string][] = [["HOLDER", t.holderName], ["EVENT DATE", when(order.event.startsAt)], ["VENUE", order.event.location], ["PURCHASED", when(order.createdAt)], ["STATUS", testOrder ? "TEST TICKET - NO PAYMENT" : t.status]];
    rows.forEach(([k, v], n) => {
      const y = 148 - n * 24;
      p.drawText(k, { x: 34, y, font: reg, size: 8, color: mute });
      const val = safe(v); p.drawText(val, { x: 120, y, font: bold, size: fit(val, bold, 11, 270), color: white });
    });
    p.drawText(t.reference, { x: 34, y: 22, font: bold, size: 13, color: flame });
    if (testOrder) p.drawText("LOCAL TEST - NO PAYMENT", { x: 410, y: 232, font: bold, size: 9, color: flame });
    const png = await pdf.embedPng(await QRCode.toBuffer(qrPayload(t.id), { margin: 1, width: 400, errorCorrectionLevel: "M" }));
    p.drawRectangle({ x: 410, y: 50, width: 170, height: 170, color: rgb(1, 1, 1) });
    p.drawImage(png, { x: 415, y: 55, width: 160, height: 160 });
    p.drawText("Scan at the entrance", { x: 436, y: 32, font: reg, size: 9, color: mute });
  }
  return pdf.save();
}
