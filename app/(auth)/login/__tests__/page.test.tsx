import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Activity } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

const { createClient, signInWithPassword, syncUserProfile, replace } = vi.hoisted(() => ({
  createClient: vi.fn(),
  signInWithPassword: vi.fn(),
  syncUserProfile: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("@/src/lib/supabase/client", () => ({ createClient }));
vi.mock("@/src/actions/auth", () => ({ syncUserProfile }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
}));

import LoginPage from "../page";

describe("login page", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    signInWithPassword.mockResolvedValue({ error: null });
    syncUserProfile.mockResolvedValue({});
    createClient.mockReturnValue({
      auth: { signInWithPassword },
    });
  });

  it("renders labeled email and password fields", () => {
    render(<LoginPage />);

    expect(screen.getByLabelText(/alamat email/i)).toHaveAttribute("autocomplete", "off");
    expect(screen.getByLabelText(/^kata sandi$/i)).toHaveAttribute("autocomplete", "off");
    expect(screen.getByRole("button", { name: "Masuk" })).toBeEnabled();
  });

  it("validates required fields with Zod before signing in", async () => {
    render(<LoginPage />);
    fireEvent.change(screen.getByLabelText(/alamat email/i), {
      target: { value: "student@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Masuk" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Kata sandi wajib diisi.");
    expect(signInWithPassword).not.toHaveBeenCalled();
  });

  it("rejects an invalid email before signing in", async () => {
    render(<LoginPage />);
    fireEvent.change(screen.getByLabelText(/alamat email/i), {
      target: { value: "not-an-email" },
    });
    fireEvent.change(screen.getByLabelText(/^kata sandi$/i), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Masuk" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Masukkan alamat email yang valid.");
    expect(signInWithPassword).not.toHaveBeenCalled();
  });

  it("disables the submit button while signing in", async () => {
    let resolveSignIn: ((value: { error: null }) => void) | undefined;
    signInWithPassword.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSignIn = resolve;
        }),
    );

    render(<LoginPage />);
    fireEvent.change(screen.getByLabelText(/alamat email/i), {
      target: { value: "student@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/^kata sandi$/i), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Masuk" }));

    expect(await screen.findByRole("button", { name: "Sedang masuk..." })).toBeDisabled();

    resolveSignIn?.({ error: null });
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Masuk" })).toBeEnabled();
    });
  });

  it("displays Supabase sign-in errors", async () => {
    signInWithPassword.mockResolvedValue({
      error: { message: "Invalid login credentials" },
    });

    render(<LoginPage />);
    fireEvent.change(screen.getByLabelText(/alamat email/i), {
      target: { value: "student@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/^kata sandi$/i), {
      target: { value: "wrong-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Masuk" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Alamat email atau kata sandi tidak sesuai.",
    );
    expect(syncUserProfile).not.toHaveBeenCalled();
  });

  it("syncs the profile and redirects after a successful sign-in", async () => {
    render(<LoginPage />);
    fireEvent.change(screen.getByLabelText(/alamat email/i), {
      target: { value: "student@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/^kata sandi$/i), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Masuk" }));

    await waitFor(() => {
      expect(signInWithPassword).toHaveBeenCalledWith({
        email: "student@example.com",
        password: "password123",
      });
      expect(syncUserProfile).toHaveBeenCalledOnce();
      expect(replace).toHaveBeenCalledWith("/");
    });

    expect(screen.getByLabelText(/alamat email/i)).toHaveValue("");
    expect(screen.getByLabelText(/^kata sandi$/i)).toHaveValue("");
  });

  it("resets inputs and stale error state when Activity hides and shows the page", async () => {
    const { rerender } = render(
      <Activity mode="visible">
        <LoginPage />
      </Activity>,
    );

    fireEvent.change(screen.getByLabelText(/alamat email/i), {
      target: { value: "lecturer@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Masuk" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Kata sandi wajib diisi.");

    fireEvent.change(screen.getByLabelText(/^kata sandi$/i), {
      target: { value: "secret123" },
    });

    rerender(
      <Activity mode="hidden">
        <LoginPage />
      </Activity>,
    );

    rerender(
      <Activity mode="visible">
        <LoginPage />
      </Activity>,
    );

    expect(screen.getByLabelText(/alamat email/i)).toHaveValue("");
    expect(screen.getByLabelText(/^kata sandi$/i)).toHaveValue("");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("displays a generic message for profile synchronization errors", async () => {
    syncUserProfile.mockRejectedValue(new Error("Profile sync failed"));

    render(<LoginPage />);
    fireEvent.change(screen.getByLabelText(/alamat email/i), {
      target: { value: "student@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/^kata sandi$/i), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Masuk" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Terjadi kesalahan. Silakan coba lagi.",
    );
    expect(replace).not.toHaveBeenCalled();
  });
});
