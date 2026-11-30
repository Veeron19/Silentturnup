import { describe, expect, it } from "vitest";

import { POST } from "@/app/api/register/route";

describe("guest registration", () => {
  it("is disabled and does not create guest accounts", async () => {
    const response = await POST();

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({
      error: "Guest registration is disabled. Tickets are delivered by email.",
    });
  });
});
