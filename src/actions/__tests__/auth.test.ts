import { beforeEach, describe, expect, it, vi } from "vite-plus/test";

const { getUser, upsert, signOutMock, redirect } = vi.hoisted(() => ({
  getUser: vi.fn(),
  upsert: vi.fn(),
  signOutMock: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock("@/src/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: {
      getUser,
      signOut: signOutMock,
    },
  })),
}));

vi.mock("next/navigation", () => ({ redirect }));

vi.mock("@/src/lib/prisma", () => ({
  prisma: {
    user: {
      upsert,
    },
  },
}));

import { signOut as signOutUser, syncUserProfile } from "@/src/actions/auth";

describe("syncUserProfile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects unauthenticated callers", async () => {
    getUser.mockResolvedValue({
      data: { user: null },
      error: null,
    });

    await expect(syncUserProfile()).rejects.toThrow("Unauthorized");
    expect(upsert).not.toHaveBeenCalled();
  });

  it("uses Supabase metadata when profile fields are omitted", async () => {
    getUser.mockResolvedValue({
      data: {
        user: {
          id: "c04dc325-005c-47db-8fbd-28d43a68c1c2",
          email: "lecturer@example.com",
          user_metadata: {
            fullName: "Ada Lecturer",
            role: "LECTURER",
          },
        },
      },
      error: null,
    });
    upsert.mockResolvedValue({ id: "c04dc325-005c-47db-8fbd-28d43a68c1c2" });

    await syncUserProfile();

    expect(upsert).toHaveBeenCalledWith({
      where: { id: "c04dc325-005c-47db-8fbd-28d43a68c1c2" },
      update: {
        email: "lecturer@example.com",
        fullName: "Ada Lecturer",
        role: "LECTURER",
      },
      create: {
        id: "c04dc325-005c-47db-8fbd-28d43a68c1c2",
        email: "lecturer@example.com",
        fullName: "Ada Lecturer",
        role: "LECTURER",
      },
    });
  });

  it("allows explicit validated profile values to override metadata", async () => {
    getUser.mockResolvedValue({
      data: {
        user: {
          id: "c04dc325-005c-47db-8fbd-28d43a68c1c2",
          email: "student@example.com",
          user_metadata: {
            fullName: "Old Name",
            role: "LECTURER",
          },
        },
      },
      error: null,
    });
    upsert.mockResolvedValue({ id: "c04dc325-005c-47db-8fbd-28d43a68c1c2" });

    await syncUserProfile({
      fullName: "  Alex Student  ",
      role: "STUDENT",
    });

    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          fullName: "Alex Student",
          role: "STUDENT",
        }),
      }),
    );
  });

  it("rejects invalid roles", async () => {
    getUser.mockResolvedValue({
      data: {
        user: {
          id: "c04dc325-005c-47db-8fbd-28d43a68c1c2",
          email: "student@example.com",
          user_metadata: {
            fullName: "Alex Student",
            role: "STUDENT",
          },
        },
      },
      error: null,
    });

    await expect(syncUserProfile({ role: "ADMIN" })).rejects.toThrow("Invalid user profile input");
    expect(upsert).not.toHaveBeenCalled();
  });

  it("rejects missing or invalid metadata", async () => {
    getUser.mockResolvedValue({
      data: {
        user: {
          id: "c04dc325-005c-47db-8fbd-28d43a68c1c2",
          email: "student@example.com",
          user_metadata: {},
        },
      },
      error: null,
    });

    await expect(syncUserProfile()).rejects.toThrow("Invalid Supabase user profile");
    expect(upsert).not.toHaveBeenCalled();
  });

  it("signs out and redirects to login", async () => {
    signOutMock.mockResolvedValue({ error: null });

    await signOutUser();

    expect(signOutMock).toHaveBeenCalledOnce();
    expect(redirect).toHaveBeenCalledWith("/login");
  });
});
