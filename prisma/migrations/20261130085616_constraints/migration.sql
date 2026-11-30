-- Run AFTER the initial `prisma migrate dev` migration. Database-level safety nets.
ALTER TABLE "TicketInventory" ADD CONSTRAINT inv_nonneg   CHECK (reserved >= 0 AND sold >= 0);
ALTER TABLE "TicketInventory" ADD CONSTRAINT inv_no_oversell CHECK (reserved + sold <= total);
ALTER TABLE "TicketWave" ADD CONSTRAINT wave_window CHECK ("closesAt" > "opensAt");
ALTER TABLE "TicketWave" ADD CONSTRAINT wave_price  CHECK (price > 0 AND quantity > 0);
ALTER TABLE "Order" ADD CONSTRAINT order_total CHECK ("totalAmount" = "unitPrice" * quantity AND quantity > 0);
