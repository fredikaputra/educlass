import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

const { submitAssignment } = vi.hoisted(() => ({
  submitAssignment: vi.fn(),
}));

vi.mock("@/src/actions/submissions", () => ({ submitAssignment }));

import { PdfUploadForm } from "../_components/pdf-upload-form";

function createPdfFile(name = "jawaban.pdf") {
  const bytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);
  return new File([bytes], name, { type: "application/pdf" });
}

describe("PdfUploadForm", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("clears the notes textarea and file input after a successful submission", async () => {
    submitAssignment.mockResolvedValue({
      ok: true,
      data: { id: "sub-1", fileName: "jawaban.pdf" },
    });

    render(
      <PdfUploadForm assignmentId="assignment-1" hasExistingSubmission={false} isLocked={false} />,
    );

    const fileInput = screen.getByLabelText(/File PDF Tugas/i) as HTMLInputElement;
    const notesTextarea = screen.getByLabelText(/Catatan untuk Dosen/i) as HTMLTextAreaElement;

    fireEvent.change(fileInput, { target: { files: [createPdfFile()] } });
    fireEvent.change(notesTextarea, { target: { value: "Ini catatan revisi saya." } });

    expect(notesTextarea.value).toBe("Ini catatan revisi saya.");

    fireEvent.click(screen.getByRole("button", { name: "Kumpulkan Tugas" }));

    await waitFor(() => {
      expect(screen.getByText("Tugas berhasil dikumpulkan.")).toBeInTheDocument();
    });

    expect(submitAssignment).toHaveBeenCalledTimes(1);
    const submittedFormData = submitAssignment.mock.calls[0]?.[0] as FormData;
    expect(submittedFormData.get("notes")).toBe("Ini catatan revisi saya.");
    expect(notesTextarea.value).toBe("");
    expect(fileInput.value).toBe("");
  });

  it("preserves the notes textarea when submission fails", async () => {
    submitAssignment.mockResolvedValue({
      ok: false,
      error: "Gagal mengunggah file PDF ke penyimpanan. Silakan coba lagi.",
    });

    render(
      <PdfUploadForm assignmentId="assignment-1" hasExistingSubmission={true} isLocked={false} />,
    );

    const fileInput = screen.getByLabelText(/File PDF Tugas/i) as HTMLInputElement;
    const notesTextarea = screen.getByLabelText(/Catatan untuk Dosen/i) as HTMLTextAreaElement;

    fireEvent.change(fileInput, { target: { files: [createPdfFile()] } });
    fireEvent.change(notesTextarea, { target: { value: "Catatan tetap ada." } });

    fireEvent.click(screen.getByRole("button", { name: "Unggah Ulang PDF" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Gagal mengunggah file PDF ke penyimpanan. Silakan coba lagi.",
      );
    });

    expect(notesTextarea.value).toBe("Catatan tetap ada.");
  });
});
