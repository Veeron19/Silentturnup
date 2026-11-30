import { z } from "zod";
import { normalizeKePhone } from "@/lib/mpesa/phone";

export const checkoutInput = z.object({
  eventId: z.string().min(1),
  waveId: z.string().min(1),
  quantity: z.number().int().min(1).max(50),
  buyer: z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().toLowerCase().email().max(200),
    phone: z.string().transform((value, ctx) =>
      normalizeKePhone(value) ?? (ctx.addIssue({ code: "custom", message: "Enter a valid Safaricom number, e.g. 0712345678." }), z.NEVER)),
  }),
  attendeeNames: z.array(z.string().trim().max(80)).max(50).optional(),
  idempotencyKey: z.string().min(20).max(100),
});
