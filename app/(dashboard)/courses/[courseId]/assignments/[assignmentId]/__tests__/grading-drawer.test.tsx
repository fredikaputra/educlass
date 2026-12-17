import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

const { getSubmissionFileUrl, gradeSubmission } = vi.hoisted(() => ({
  getSubmissionFileUrl: vi.fn(),
  gradeSubmission: vi.fn(),
}));

vi.mock("@/src/actions/submissions", () => ({
  getSubmissionFileUrl,
  gradeSubmission,
}));

import { GradingDrawer } from "../_components/grading-drawer";

const baseProps = {
  submissionId: "sub-1",
  studentName: "Siti Rahma",
  studentEmail: "siti@example.com",
  fileName: "jawaban-algoritma.pdf",
  studentNotes: "Lampiran berisi grafik kompleksitas.",
  rubricCriteria: ["Kejelasan", "Ketepatan Teknis", "Contoh"],
  maxScore: 50,
  initialRubricScores: null,
  initialFeedback: null,
  isGraded: false,
};

describe("GradingDrawer", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    getSubmissionFileUrl.mockResolvedValue({
      ok: true,
      data: {
        signedUrl: "https://storage.supabase.co/signed/jawaban-algoritma.pdf?token=abc",
        fileName: "jawaban-algoritma.pdf",
      },
    });
  });

  it("loads PDF preview, live-calculates equal-weight score, submits, and closes on success", async () => {
    gradeSubmission.mockResolvedValue({
      ok: true,
      data: {
        id: "sub-1",
        score: 33,
        gradedAt: "2026-12-17T06:00:00.000Z",
      },
    });

    render(<GradingDrawer {...baseProps} />);

    fireEvent.click(screen.getByRole("button", { name: "Beri Nilai" }));

    expect(getSubmissionFileUrl).toHaveBeenCalledWith("sub-1");

    await waitFor(() => {
      const iframe = screen.getByTitle("Pratinjau PDF jawaban-algoritma.pdf") as HTMLIFrameElement;
      expect(iframe.src).toBe("https://storage.supabase.co/signed/jawaban-algoritma.pdf?token=abc");
    });

    expect(screen.getByRole("link", { name: /Buka di Tab Baru/i })).toHaveAttribute(
      "href",
      "https://storage.supabase.co/signed/jawaban-algoritma.pdf?token=abc",
    );
    expect(screen.getByTestId("live-final-score")).toHaveTextContent("— / 50");

    fireEvent.change(screen.getByLabelText("1. Kejelasan"), { target: { value: "100" } });
    fireEvent.change(screen.getByLabelText("2. Ketepatan Teknis"), { target: { value: "100" } });
    fireEvent.change(screen.getByLabelText("3. Contoh"), { target: { value: "0" } });

    expect(screen.getByTestId("live-final-score")).toHaveTextContent("33 / 50");
    expect(screen.getByTestId("live-final-score")).toHaveTextContent("Rata-rata rubrik: 66.7/100");

    fireEvent.change(screen.getByLabelText(/Umpan Balik untuk Mahasiswa/i), {
      target: { value: "Tambahkan contoh kasus uji." },
    });

    fireEvent.click(screen.getByRole("button", { name: "Simpan Nilai" }));

    await waitFor(() => {
      expect(gradeSubmission).toHaveBeenCalledWith({
        submissionId: "sub-1",
        criterionScores: [100, 100, 0],
        feedback: "Tambahkan contoh kasus uji.",
      });
    });

    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Simpan Nilai" })).not.toBeInTheDocument();
    });
  });

  it("prefills existing rubric scores and feedback when editing a graded submission", async () => {
    render(
      <GradingDrawer
        {...baseProps}
        initialFeedback="Analisis sudah rapi."
        initialRubricScores={[80, 90, 95]}
        isGraded
        maxScore={100}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Edit Nilai" }));

    await waitFor(() => {
      expect(screen.getByTitle("Pratinjau PDF jawaban-algoritma.pdf")).toBeInTheDocument();
    });

    expect((screen.getByLabelText("1. Kejelasan") as HTMLInputElement).value).toBe("80");
    expect((screen.getByLabelText("2. Ketepatan Teknis") as HTMLInputElement).value).toBe("90");
    expect((screen.getByLabelText("3. Contoh") as HTMLInputElement).value).toBe("95");
    expect(
      (screen.getByLabelText(/Umpan Balik untuk Mahasiswa/i) as HTMLTextAreaElement).value,
    ).toBe("Analisis sudah rapi.");
    expect(screen.getByTestId("live-final-score")).toHaveTextContent("88 / 100");
    expect(screen.getByRole("button", { name: "Perbarui Nilai" })).toBeInTheDocument();
  });

  it("validates criterion bounds client-side and keeps drawer open on server errors", async () => {
    gradeSubmission.mockResolvedValue({
      ok: false,
      error: "Anda tidak memiliki akses untuk menilai pengumpulan ini.",
    });

    render(<GradingDrawer {...baseProps} />);

    fireEvent.click(screen.getByRole("button", { name: "Beri Nilai" }));

    await waitFor(() => {
      expect(screen.getByTitle("Pratinjau PDF jawaban-algoritma.pdf")).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText("1. Kejelasan"), { target: { value: "105" } });
    fireEvent.change(screen.getByLabelText("2. Ketepatan Teknis"), { target: { value: "90" } });
    fireEvent.change(screen.getByLabelText("3. Contoh"), { target: { value: "80" } });

    fireEvent.click(screen.getByRole("button", { name: "Simpan Nilai" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Semua kriteria rubrik harus diisi dengan angka antara 0 dan 100.",
    );
    expect(gradeSubmission).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("1. Kejelasan"), { target: { value: "85" } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan Nilai" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Anda tidak memiliki akses untuk menilai pengumpulan ini.",
      );
    });
    expect(screen.getByRole("button", { name: "Simpan Nilai" })).toBeInTheDocument();
  });

  it("displays a PDF preview error with retry while still allowing rubric grading", async () => {
    getSubmissionFileUrl
      .mockResolvedValueOnce({
        ok: false,
        error: "Gagal membuat tautan pratinjau file PDF.",
      })
      .mockResolvedValueOnce({
        ok: true,
        data: {
          signedUrl: "https://storage.supabase.co/signed/retry.pdf?token=xyz",
          fileName: "jawaban-algoritma.pdf",
        },
      });
    gradeSubmission.mockResolvedValue({
      ok: true,
      data: {
        id: "sub-1",
        score: 45,
        gradedAt: "2026-12-17T06:10:00.000Z",
      },
    });

    render(<GradingDrawer {...baseProps} />);

    fireEvent.click(screen.getByRole("button", { name: "Beri Nilai" }));

    await waitFor(() => {
      expect(screen.getByText("Gagal membuat tautan pratinjau file PDF.")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Coba Lagi" }));

    await waitFor(() => {
      const iframe = screen.getByTitle("Pratinjau PDF jawaban-algoritma.pdf") as HTMLIFrameElement;
      expect(iframe.src).toBe("https://storage.supabase.co/signed/retry.pdf?token=xyz");
    });

    fireEvent.change(screen.getByLabelText("1. Kejelasan"), { target: { value: "90" } });
    fireEvent.change(screen.getByLabelText("2. Ketepatan Teknis"), { target: { value: "90" } });
    fireEvent.change(screen.getByLabelText("3. Contoh"), { target: { value: "90" } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan Nilai" }));

    await waitFor(() => {
      expect(gradeSubmission).toHaveBeenCalledWith({
        submissionId: "sub-1",
        criterionScores: [90, 90, 90],
        feedback: "",
      });
    });
  });
});
