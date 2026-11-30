import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
const db = new PrismaClient();
async function main() {
  const email = process.env.SEED_ADMIN_EMAIL?.toLowerCase(), pw = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !pw || pw.length < 12) throw new Error("Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (12+ chars).");
  const passwordHash = await bcrypt.hash(pw, 12);
  await db.user.upsert({
    where: { email },
    update: { name: "Super Admin", role: "SUPER_ADMIN", passwordHash, isActive: true },
    create: { email, name: "Super Admin", role: "SUPER_ADMIN", passwordHash },
  });
  console.log("Super admin ready:", email);
}
main().finally(() => db.$disconnect());
