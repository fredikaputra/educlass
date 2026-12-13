import { describe, expect, it } from "vite-plus/test";

import { getAuthErrorMessage } from "@/src/lib/auth-error-message";

describe("getAuthErrorMessage", () => {
  it("uses a generic message when Supabase configuration is missing", () => {
    expect(
      getAuthErrorMessage(
        new Error("Supabase public environment variables are required"),
        "sign-in",
      ),
    ).toBe("Terjadi kesalahan. Silakan coba lagi.");
  });

  it("translates common sign-in errors", () => {
    expect(getAuthErrorMessage(new Error("Invalid login credentials"), "sign-in")).toBe(
      "Alamat email atau kata sandi tidak sesuai.",
    );
    expect(getAuthErrorMessage({ code: "email_not_confirmed" }, "sign-in")).toBe(
      "Alamat email Anda belum dikonfirmasi.",
    );
  });

  it("uses a generic message for server and network login errors", () => {
    expect(getAuthErrorMessage({ code: "unexpected_failure" }, "sign-in")).toBe(
      "Terjadi kesalahan. Silakan coba lagi.",
    );
    expect(getAuthErrorMessage(new Error("Failed to fetch"), "sign-in")).toBe(
      "Terjadi kesalahan. Silakan coba lagi.",
    );
  });

  it("shows specific signup errors for invalid email, weak password, and duplicates", () => {
    expect(getAuthErrorMessage({ code: "email_exists" }, "sign-up")).toBe(
      "Email ini sudah terdaftar. Silakan masuk.",
    );
    expect(getAuthErrorMessage({ code: "email_address_invalid" }, "sign-up")).toBe(
      "Alamat email tidak valid.",
    );
    expect(getAuthErrorMessage({ code: "weak_password" }, "sign-up")).toBe(
      "Kata sandi terlalu lemah. Gunakan kata sandi yang lebih kuat.",
    );
  });

  it("uses a generic message for server-side signup errors", () => {
    expect(getAuthErrorMessage({ code: "unexpected_failure" }, "sign-up")).toBe(
      "Terjadi kesalahan. Silakan coba lagi.",
    );
    expect(getAuthErrorMessage({ code: "over_email_send_rate_limit" }, "sign-up")).toBe(
      "Terjadi kesalahan. Silakan coba lagi.",
    );
  });

  it("provides an Indonesian message when profile synchronization fails", () => {
    expect(getAuthErrorMessage(new Error("Database unavailable"), "profile")).toBe(
      "Terjadi kesalahan. Silakan coba lagi.",
    );
  });
});
