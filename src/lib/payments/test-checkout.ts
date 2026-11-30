import { db } from "@/lib/db";
import { issueTickets } from "@/lib/tickets/generate";
import { reserveTickets, type ReserveInput } from "@/lib/waves/reserve";

export async function startTestCheckout(input: ReserveInput) {
  const order = await reserveTickets(input);

  if (order.status === "TEST_PAID") return order;
  if (order.status !== "PENDING") throw new Error("This order is no longer available for a test checkout.");

  await db.$transaction(async (tx) => {
    const claimed = await tx.order.updateMany({
      where: { id: order.id, status: "PENDING" },
      data: { status: "TEST_PAID" },
    });
    if (claimed.count !== 1) throw new Error("This reservation has already been completed or expired.");

    const moved = await tx.$executeRaw`
      UPDATE "TicketInventory"
      SET reserved = reserved - ${order.quantity}, sold = sold + ${order.quantity}
      WHERE "waveId" = ${order.waveId} AND reserved >= ${order.quantity}
    `;
    if (moved !== 1) throw new Error("Ticket inventory changed before the test checkout completed.");

    await issueTickets(tx, order.id);
  });

  return db.order.findUniqueOrThrow({ where: { id: order.id } });
}
