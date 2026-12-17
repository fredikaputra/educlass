import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

const { createClient } = vi.hoisted(() => ({
  createClient: vi.fn(),
}));

vi.mock("@supabase/supabase-js", () => ({ createClient }));

import { createAdminClient } from "../admin";

describe("Supabase admin client", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("uses the project URL and service role key with non-persistent auth options", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service_role_secret");

    createAdminClient();

    expect(createClient).toHaveBeenCalledWith(
      "https://project.supabase.co",
      "service_role_secret",
      {
        auth: {
          autoRefreshToken: false,
          detectSessionInUrl: false,
          persistSession: false,
        },
      },
    );
  });

  it("throws when NEXT_PUBLIC_SUPABASE_URL is missing", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service_role_secret");

    expect(() => createAdminClient()).toThrow("NEXT_PUBLIC_SUPABASE_URL is required");
    expect(createClient).not.toHaveBeenCalled();
  });

  it("throws when SUPABASE_SERVICE_ROLE_KEY is missing", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");

    expect(() => createAdminClient()).toThrow("SUPABASE_SERVICE_ROLE_KEY is required");
    expect(createClient).not.toHaveBeenCalled();
  });
});
