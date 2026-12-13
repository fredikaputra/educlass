import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

const { createClient, signUp, syncUserProfile, replace } = vi.hoisted(() => ({
  createClient: vi.fn(),
  signUp: vi.fn(),
  syncUserProfile: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("@/src/lib/supabase/client", () => ({ createClient }));
vi.mock("@/src/actions/auth", () => ({ syncUserProfile }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
}));

import RegisterPage from "../page";

describe("register page", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    signUp.mockResolvedValue({
      data: { session: { access_token: "session-token" } },
      error: null,
    });
    syncUserProfile.mockResolvedValue({});
    createClient.mockReturnValue({
      auth: { signUp },
    });
  });

  function fillRequiredFields(password = "secure123") {
    fireEvent.change(screen.getByLabelText(/nama lengkap/i), {
      target: { value: "Alex Student" },
    });
    fireEvent.change(screen.getByLabelText(/alamat email/i), {
      target: { value: "alex@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/^kata sandi$/i), {
      target: { value: password },
    });
  }

  it("renders registration fields and role choices", () => {
    render(<RegisterPage />);

    expect(screen.getByLabelText(/nama lengkap/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/alamat email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^kata sandi$/i)).toHaveAttribute("minLength", "6");
    expect(screen.getByRole("radio", { name: "Dosen" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Mahasiswa" })).not.toBeChecked();
  });

  it("blocks passwords shorter than six characters", async () => {
    render(<RegisterPage />);
    fillRequiredFields("12345");
    fireEvent.click(screen.getByRole("button", { name: "Buat akun" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Kata sandi minimal 6 karakter.");
    expect(signUp).not.toHaveBeenCalled();
    expect(syncUserProfile).not.toHaveBeenCalled();
  });

  it("signs up with the selected role, syncs the profile, and redirects", async () => {
    render(<RegisterPage />);
    fillRequiredFields();
    fireEvent.click(screen.getByRole("radio", { name: "Mahasiswa" }));
    fireEvent.click(screen.getByRole("button", { name: "Buat akun" }));

    await waitFor(() => {
      expect(signUp).toHaveBeenCalledWith({
        email: "alex@example.com",
        password: "secure123",
        options: {
          data: {
            fullName: "Alex Student",
            role: "STUDENT",
          },
        },
      });
      expect(syncUserProfile).toHaveBeenCalledWith({
        fullName: "Alex Student",
        role: "STUDENT",
      });
      expect(replace).toHaveBeenCalledWith("/");
    });
  });

  it("shows an email-specific error when the signup email is already registered", async () => {
    signUp.mockResolvedValue({
      data: { session: null },
      error: { code: "email_exists", message: "User already registered" },
    });

    render(<RegisterPage />);
    fillRequiredFields();
    fireEvent.click(screen.getByRole("button", { name: "Buat akun" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Email ini sudah terdaftar. Silakan masuk.",
    );
  });

  it("shows a generic error for server-side signup failures", async () => {
    signUp.mockResolvedValue({
      data: { session: null },
      error: { code: "unexpected_failure", message: "Internal server error" },
    });

    render(<RegisterPage />);
    fillRequiredFields();
    fireEvent.click(screen.getByRole("button", { name: "Buat akun" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Terjadi kesalahan. Silakan coba lagi.",
    );
    expect(screen.queryByText(/unexpected_failure|internal server/i)).not.toBeInTheDocument();
  });

  it("shows a generic error when profile synchronization fails", async () => {
    syncUserProfile.mockRejectedValue(new Error("Database unavailable"));

    render(<RegisterPage />);
    fillRequiredFields();
    fireEvent.click(screen.getByRole("button", { name: "Buat akun" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Terjadi kesalahan. Silakan coba lagi.",
    );
    expect(screen.queryByText(/profil akun/i)).not.toBeInTheDocument();
  });

  it("shows a login prompt when signup returns no session", async () => {
    signUp.mockResolvedValue({
      data: { session: null },
      error: null,
    });

    render(<RegisterPage />);
    fillRequiredFields();
    fireEvent.click(screen.getByRole("button", { name: "Buat akun" }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Akun berhasil dibuat. Anda dapat masuk sekarang.",
    );
    expect(syncUserProfile).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });
});
