import { z } from "zod";
const cloudinaryMedia = z.string().url().startsWith("https://res.cloudinary.com/");
const localImage = z.string().regex(/^\/[a-z0-9][a-z0-9/_-]*\.(?:jpg|jpeg|png|webp)$/i);
const imageMedia = z.union([cloudinaryMedia, localImage]).nullable().optional();
const videoMedia = cloudinaryMedia.nullable().optional();
export const eventInput = z.object({
  name: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(5000),
  location: z.string().trim().min(2).max(200),
  startsAt: z.string().datetime({ offset: true }),
  capacity: z.number().int().min(1).max(100_000),
  posterUrl: imageMedia, bannerUrl: imageMedia, videoUrl: videoMedia,
  status: z.enum(["DRAFT", "PUBLISHED", "CANCELLED", "COMPLETED"]).optional(),
});
export const eventPatch = eventInput.partial();
export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "event";
