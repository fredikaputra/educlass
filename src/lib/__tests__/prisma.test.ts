import { describe, expect, it, vi } from "vite-plus/test";

describe("Prisma singleton", () => {
  it("returns the exact same PrismaClient reference on repeated imports", async () => {
    vi.stubEnv("DATABASE_URL", "mysql://test:test@localhost:3306/educlass");

    const first = await import("@/src/lib/prisma");
    const second = await import("@/src/lib/prisma");

    expect(first.prisma).toBe(second.prisma);
  });
});
