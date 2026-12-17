import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

import DashboardError from "../(dashboard)/error";
import DashboardNotFound from "../(dashboard)/not-found";
import RootError from "../error";
import RootNotFound from "../not-found";

describe("error boundaries and not-found pages", () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    cleanup();
  });

  it("renders DashboardError with digest and calls retry on click", () => {
    const retry = vi.fn();
    const error = Object.assign(new Error("Database offline"), { digest: "ERR-42" });

    render(<DashboardError error={error} retry={retry} />);

    expect(screen.getByRole("heading", { name: "Gagal memuat halaman" })).toBeInTheDocument();
    expect(screen.getByText("Kode referensi: ERR-42")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Kembali ke Dashboard" })).toHaveAttribute("href", "/");

    fireEvent.click(screen.getByRole("button", { name: "Coba Lagi" }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("renders RootError and calls retry on click", () => {
    const retry = vi.fn();

    render(<RootError error={new Error("Unexpected crash")} retry={retry} />);

    expect(screen.getByRole("heading", { name: "Terjadi kesalahan" })).toBeInTheDocument();
    expect(screen.queryByText(/Kode referensi:/i)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Kembali ke Dashboard" })).toHaveAttribute("href", "/");

    fireEvent.click(screen.getByRole("button", { name: "Coba Lagi" }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("renders DashboardNotFound and RootNotFound with navigation links", () => {
    const { unmount } = render(<DashboardNotFound />);

    expect(screen.getByRole("heading", { name: "Data tidak ditemukan" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Kembali ke Mata Kuliah" })).toHaveAttribute(
      "href",
      "/courses",
    );
    expect(screen.getByRole("link", { name: "Ke Dashboard" })).toHaveAttribute("href", "/");

    unmount();

    render(<RootNotFound />);

    expect(screen.getByRole("heading", { name: "Halaman tidak ditemukan" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Kembali ke Dashboard" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Lihat Mata Kuliah" })).toHaveAttribute(
      "href",
      "/courses",
    );
  });
});
