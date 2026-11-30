import { describe, expect, it } from "vitest";
import { slugify, eventInput } from "../src/lib/events/schema";
import { eatInputToIso, isoToEatInput } from "../src/lib/time";
describe("events", () => {
  it("slugifies", () => expect(slugify("Game Night: Experience!")).toBe("game-night-experience"));
  it("EAT round-trips", () => expect(isoToEatInput(new Date(eatInputToIso("2026-12-12T19:00")))).toBe("2026-12-12T19:00"));
  it("rejects non-Cloudinary media", () =>
    expect(eventInput.safeParse({ name: "Abc", description: "long enough text", location: "Nairobi", startsAt: "2026-12-12T19:00:00+03:00", capacity: 10, posterUrl: "https://evil.com/a.png" }).success).toBe(false));
});
