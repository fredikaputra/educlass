import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { NextRequest } from "next/server";

const { createServerClient, getUser } = vi.hoisted(() => ({
  createServerClient: vi.fn(),
  getUser: vi.fn(),
}));

vi.mock("@supabase/ssr", () => ({ createServerClient }));

import { proxy } from "@/proxy";

describe("auth proxy", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
    getUser.mockResolvedValue({ data: { user: null }, error: null });
    createServerClient.mockReturnValue({ auth: { getUser } });
  });

  it("redirects unauthenticated visitors from protected routes to login", async () => {
    const response = await proxy(new NextRequest("https://educlass.test/courses"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("https://educlass.test/login");
  });

  it("allows authenticated visitors through to protected routes", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });

    const response = await proxy(new NextRequest("https://educlass.test/courses"));

    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  it("redirects authenticated visitors away from login and registration", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });

    const loginResponse = await proxy(new NextRequest("https://educlass.test/login"));
    const registerResponse = await proxy(new NextRequest("https://educlass.test/register"));

    expect(loginResponse.headers.get("location")).toBe("https://educlass.test/");
    expect(registerResponse.headers.get("location")).toBe("https://educlass.test/");
  });

  it("allows unauthenticated visitors to access login and registration", async () => {
    const loginResponse = await proxy(new NextRequest("https://educlass.test/login"));
    const registerResponse = await proxy(new NextRequest("https://educlass.test/register"));

    expect(loginResponse.headers.get("x-middleware-next")).toBe("1");
    expect(registerResponse.headers.get("x-middleware-next")).toBe("1");
  });
});
