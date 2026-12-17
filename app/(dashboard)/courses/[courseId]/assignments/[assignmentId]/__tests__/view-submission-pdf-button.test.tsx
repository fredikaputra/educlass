import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

const { getSubmissionFileUrl } = vi.hoisted(() => ({
  getSubmissionFileUrl: vi.fn(),
}));

vi.mock("@/src/actions/submissions", () => ({ getSubmissionFileUrl }));

import { ViewSubmissionPdfButton } from "../_components/view-submission-pdf-button";

describe("ViewSubmissionPdfButton", () => {
  const originalOpen = window.open;

  afterEach(() => {
    window.open = originalOpen;
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("opens the signed PDF URL directly in a new tab after fetching it", async () => {
    const openSpy = vi.fn(() => null);
    window.open = openSpy;

    getSubmissionFileUrl.mockResolvedValue({
      ok: true,
      data: {
        signedUrl: "https://storage.supabase.co/signed/jawaban.pdf?token=abc",
        fileName: "jawaban.pdf",
      },
    });

    render(<ViewSubmissionPdfButton fileName="jawaban.pdf" submissionId="sub-1" />);

    fireEvent.click(screen.getByRole("button", { name: "Lihat PDF" }));

    expect(openSpy).not.toHaveBeenCalled();

    await waitFor(() => {
      expect(openSpy).toHaveBeenCalledTimes(1);
    });

    expect(openSpy).toHaveBeenCalledWith(
      "https://storage.supabase.co/signed/jawaban.pdf?token=abc",
      "_blank",
      "noopener,noreferrer",
    );
    expect(screen.queryByText(/Pop-up diblokir browser/i)).not.toBeInTheDocument();
  });

  it("does not open a tab and shows an error alert when fetching the signed URL fails", async () => {
    const openSpy = vi.fn();
    window.open = openSpy;

    getSubmissionFileUrl.mockResolvedValue({
      ok: false,
      error: "Gagal membuat tautan pratinjau file PDF.",
    });

    render(<ViewSubmissionPdfButton fileName="jawaban.pdf" submissionId="sub-1" />);

    fireEvent.click(screen.getByRole("button", { name: "Lihat PDF" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Gagal membuat tautan pratinjau file PDF.",
      );
    });

    expect(openSpy).not.toHaveBeenCalled();
  });
});
