import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

const { createClient, getUser, findUnique, upsertUserProfile, io, redirect } = vi.hoisted(() => ({
  createClient: vi.fn(),
  getUser: vi.fn(),
  findUnique: vi.fn(),
  upsertUserProfile: vi.fn(),
  io: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock("@/src/lib/supabase/server", () => ({ createClient }));
vi.mock("@/src/lib/prisma", () => ({
  prisma: {
    user: { findUnique },
  },
}));
vi.mock("@/src/lib/user-profile", () => ({ upsertUserProfile }));
vi.mock("next/cache", () => ({ io }));
vi.mock("next/navigation", () => ({ redirect }));

import { getCurrentUserProfile } from "@/src/lib/current-user";

describe("getCurrentUserProfile", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  beforeEach(() => {
    io.mockResolvedValue(undefined);
    createClient.mockResolvedValue({ auth: { getUser } });
  });

  it("repairs an orphaned Supabase session from user metadata", async () => {
    const authUser = {
      id: "c04dc325-005c-47db-8fbd-28d43a68c1c2",
      email: "lecturer@example.com",
      user_metadata: {
        fullName: "Ada Lecturer",
        role: "LECTURER",
      },
    };
    const profile = {
      id: authUser.id,
      email: authUser.email,
      fullName: "Ada Lecturer",
      role: "LECTURER",
    };
    getUser.mockResolvedValue({ data: { user: authUser }, error: null });
    findUnique.mockResolvedValue(null);
    upsertUserProfile.mockResolvedValue(profile);

    await expect(getCurrentUserProfile()).resolves.toEqual(profile);

    expect(findUnique).toHaveBeenCalledWith({ where: { id: authUser.id } });
    expect(upsertUserProfile).toHaveBeenCalledWith(authUser);
  });

  it("returns an existing database profile without rewriting it", async () => {
    const profile = {
      id: "c04dc325-005c-47db-8fbd-28d43a68c1c2",
      email: "student@example.com",
      fullName: "Alex Student",
      role: "STUDENT",
    };
    getUser.mockResolvedValue({
      data: {
        user: {
          id: profile.id,
          email: profile.email,
          user_metadata: {},
        },
      },
      error: null,
    });
    findUnique.mockResolvedValue(profile);

    await expect(getCurrentUserProfile()).resolves.toEqual(profile);

    expect(upsertUserProfile).not.toHaveBeenCalled();
  });

  it("redirects unauthenticated visitors to login", async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: null });
    redirect.mockImplementation((path) => {
      throw new Error(`NEXT_REDIRECT:${path}`);
    });

    await expect(getCurrentUserProfile()).rejects.toThrow("NEXT_REDIRECT:/login");
    expect(findUnique).not.toHaveBeenCalled();
  });
});
