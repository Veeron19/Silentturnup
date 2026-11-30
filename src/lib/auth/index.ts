import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { authConfig } from "./config";
import { rateLimit } from "@/lib/rate-limit";
import { ADMIN_ROLES } from "./permissions";

const creds = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(72) });
const DUMMY = bcrypt.hashSync("not-a-real-password", 12); // equalises timing when user is missing

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      async authorize(raw) {
        const p = creds.safeParse(raw);
        if (!p.success) return null;
        if (!rateLimit(`login:${p.data.email}`, 8, 15 * 60_000)) return null;
        const user = await db.user.findUnique({ where: { email: p.data.email } });
        const ok = await bcrypt.compare(p.data.password, user?.passwordHash ?? DUMMY);
        if (!user || !ok || !user.isActive || !ADMIN_ROLES.includes(user.role)) return null;
        return { id: user.id, name: user.name, email: user.email, role: user.role };
      },
    }),
  ],
});
