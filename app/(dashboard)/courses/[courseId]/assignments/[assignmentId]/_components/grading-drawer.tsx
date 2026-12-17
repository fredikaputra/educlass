"use client";

import { ClipboardCheck, ExternalLink, FileText, LoaderCircle, RefreshCw, X } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState, useTransition } from "react";

import { getSubmissionFileUrl, gradeSubmission } from "@/src/actions/submissions";
import {
  calculateEqualWeightScore,
  MAX_CRITERION_SCORE,
  MIN_CRITERION_SCORE,
} from "@/src/lib/grading";

type GradingDrawerProps = {
  submissionId: string;
  studentName: string;
  studentEmail: string;
  fileName: string;
  studentNotes: string | null;
  rubricCriteria: string[];
  maxScore: number;
  initialRubricScores: number[] | null;
  initialFeedback: string | null;
  isGraded: boolean;
};

function parseCriterionScores(inputs: string[], expectedCount: number): number[] | null {
  if (expectedCount === 0 || inputs.length !== expectedCount) {
    return null;
  }

  const parsed: number[] = [];
  for (const raw of inputs) {
    const trimmed = raw.trim();
    if (trimmed === "") {
      return null;
    }

    const value = Number(trimmed);
    if (!Number.isFinite(value) || value < MIN_CRITERION_SCORE || value > MAX_CRITERION_SCORE) {
      return null;
    }

    parsed.push(value);
  }

  return parsed;
}

export function GradingDrawer({
  submissionId,
  studentName,
  studentEmail,
  fileName,
  studentNotes,
  rubricCriteria,
  maxScore,
  initialRubricScores,
  initialFeedback,
  isGraded,
}: GradingDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pdfRequestIdRef = useRef(0);

  const titleId = useId();
  const feedbackId = useId();
  const criterionPrefixId = useId();

  const [isOpen, setIsOpen] = useState(false);
  const [scoreInputs, setScoreInputs] = useState<string[]>(() => rubricCriteria.map(() => ""));
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [signedPdfUrl, setSignedPdfUrl] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [isLoadingPdf, setIsLoadingPdf] = useState(false);
  const [isPending, startTransition] = useTransition();

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    return () => {
      if (dialog) {
        if (typeof dialog.close === "function") {
          if (dialog.open) {
            dialog.close();
          }
        } else {
          dialog.removeAttribute("open");
        }
      }
    };
  }, []);

  function buildInitialScoreInputs() {
    if (initialRubricScores && initialRubricScores.length === rubricCriteria.length) {
      return initialRubricScores.map((score) => String(score));
    }

    return rubricCriteria.map(() => "");
  }

  async function loadPdfPreview() {
    const requestId = ++pdfRequestIdRef.current;
    setIsLoadingPdf(true);
    setPdfError(null);

    try {
      const result = await getSubmissionFileUrl(submissionId);
      if (pdfRequestIdRef.current !== requestId) {
        return;
      }

      if (!result.ok) {
        setSignedPdfUrl(null);
        setPdfError(result.error);
        return;
      }

      setSignedPdfUrl(result.data.signedUrl);
    } catch {
      if (pdfRequestIdRef.current === requestId) {
        setSignedPdfUrl(null);
        setPdfError("Gagal memuat pratinjau file PDF.");
      }
    } finally {
      if (pdfRequestIdRef.current === requestId) {
        setIsLoadingPdf(false);
      }
    }
  }

  function openDrawer() {
    setScoreInputs(buildInitialScoreInputs());
    setFeedback(initialFeedback ?? "");
    setError(null);
    setSignedPdfUrl(null);
    setPdfError(null);
    setIsOpen(true);

    const dialog = dialogRef.current;
    if (dialog) {
      if (typeof dialog.showModal === "function") {
        if (!dialog.open) {
          dialog.showModal();
        }
      } else {
        dialog.setAttribute("open", "");
      }
    }

    void loadPdfPreview();
  }

  function closeDrawer() {
    pdfRequestIdRef.current += 1;
    setIsOpen(false);
    setSignedPdfUrl(null);
    setPdfError(null);
    setIsLoadingPdf(false);
    setError(null);

    const dialog = dialogRef.current;
    if (dialog) {
      if (typeof dialog.close === "function") {
        if (dialog.open) {
          dialog.close();
        }
      } else {
        dialog.removeAttribute("open");
      }
    }
  }

  function handleScoreChange(index: number, value: string) {
    setError(null);
    setScoreInputs((prev) => prev.map((item, idx) => (idx === index ? value : item)));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const criterionScores = parseCriterionScores(scoreInputs, rubricCriteria.length);
    if (!criterionScores) {
      setError("Semua kriteria rubrik harus diisi dengan angka antara 0 dan 100.");
      return;
    }

    startTransition(async () => {
      try {
        const result = await gradeSubmission({
          submissionId,
          criterionScores,
          feedback,
        });

        if (!result.ok) {
          setError(result.error);
          return;
        }

        closeDrawer();
      } catch {
        setError("Gagal menyimpan penilaian. Silakan coba lagi.");
      }
    });
  }

  const parsedScores = parseCriterionScores(scoreInputs, rubricCriteria.length);
  const liveScore =
    parsedScores && rubricCriteria.length > 0
      ? calculateEqualWeightScore(parsedScores, maxScore)
      : null;
  const averagePercent =
    parsedScores && parsedScores.length > 0
      ? parsedScores.reduce((sum, value) => sum + value, 0) / parsedScores.length
      : null;

  return (
    <>
      <button
        className={
          isGraded
            ? "inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
            : "inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700"
        }
        onClick={openDrawer}
        type="button"
      >
        <ClipboardCheck aria-hidden="true" size={14} />
        {isGraded ? "Edit Nilai" : "Beri Nilai"}
      </button>

      <dialog
        aria-labelledby={titleId}
        className="m-0 ml-auto h-dvh max-h-dvh w-full max-w-2xl border-l border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/50 backdrop:backdrop-blur-xs open:flex open:flex-col"
        onCancel={(event) => {
          event.preventDefault();
          closeDrawer();
        }}
        ref={dialogRef}
      >
        {isOpen ? (
          <>
            <header className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-lg font-semibold text-slate-950" id={titleId}>
                    {studentName}
                  </h2>
                  <span
                    className={
                      isGraded
                        ? "rounded-lg bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700"
                        : "rounded-lg bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800"
                    }
                  >
                    {isGraded ? "Sudah Dinilai" : "Belum Dinilai"}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-xs text-slate-500">{studentEmail}</p>
              </div>

              <button
                aria-label="Tutup panel penilaian"
                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                disabled={isPending}
                onClick={closeDrawer}
                type="button"
              >
                <X aria-hidden="true" size={18} />
              </button>
            </header>

            <form className="flex min-h-0 flex-1 flex-col" noValidate onSubmit={handleSubmit}>
              <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-5">
                <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <FileText aria-hidden="true" className="shrink-0 text-blue-600" size={16} />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900">Pratinjau PDF</p>
                        <p className="truncate text-xs text-slate-600">{fileName}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
                        disabled={isLoadingPdf}
                        onClick={() => void loadPdfPreview()}
                        type="button"
                      >
                        <RefreshCw
                          aria-hidden="true"
                          className={isLoadingPdf ? "animate-spin" : undefined}
                          size={12}
                        />
                        Muat Ulang
                      </button>

                      {signedPdfUrl ? (
                        <a
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-50"
                          href={signedPdfUrl}
                          rel="noopener noreferrer"
                          target="_blank"
                        >
                          Buka di Tab Baru
                          <ExternalLink aria-hidden="true" size={12} />
                        </a>
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-3">
                    {isLoadingPdf ? (
                      <div className="flex h-48 flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-600">
                        <LoaderCircle aria-hidden="true" className="animate-spin" size={20} />
                        <span>Memuat pratinjau PDF...</span>
                      </div>
                    ) : pdfError ? (
                      <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-8 text-center">
                        <p className="text-xs font-medium text-red-700">{pdfError}</p>
                        <button
                          className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100"
                          onClick={() => void loadPdfPreview()}
                          type="button"
                        >
                          <RefreshCw aria-hidden="true" size={12} />
                          Coba Lagi
                        </button>
                      </div>
                    ) : signedPdfUrl ? (
                      <iframe
                        className="h-80 w-full rounded-xl border border-slate-200 bg-white"
                        src={signedPdfUrl}
                        title={`Pratinjau PDF ${fileName}`}
                      />
                    ) : null}
                  </div>
                </section>

                {studentNotes ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700">
                    <span className="font-semibold text-slate-900">Catatan Mahasiswa: </span>
                    {studentNotes}
                  </div>
                ) : null}

                <section className="space-y-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-950">
                      Penilaian Rubrik (Bobot Sama)
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Masukkan nilai 0–100 untuk setiap kriteria penilaian.
                    </p>
                  </div>

                  <div className="space-y-3">
                    {rubricCriteria.map((criterion, index) => {
                      const inputId = `${criterionPrefixId}-${index}`;
                      return (
                        <div
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3"
                          key={`${submissionId}-criterion-${index}`}
                        >
                          <label
                            className="min-w-0 flex-1 text-sm font-medium text-slate-800"
                            htmlFor={inputId}
                          >
                            {index + 1}. {criterion}
                          </label>

                          <div className="flex items-center gap-2">
                            <input
                              className="w-24 rounded-lg border border-slate-300 px-3 py-1.5 text-right text-sm font-semibold text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                              id={inputId}
                              inputMode="numeric"
                              max={MAX_CRITERION_SCORE}
                              min={MIN_CRITERION_SCORE}
                              onChange={(event) => handleScoreChange(index, event.target.value)}
                              placeholder="0–100"
                              required
                              step={1}
                              type="number"
                              value={scoreInputs[index] ?? ""}
                            />
                            <span className="text-xs font-medium text-slate-500">/ 100</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <output
                  className="block rounded-xl border border-blue-200 bg-blue-50/70 p-4"
                  data-testid="live-final-score"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-blue-800">
                        Pratinjau Nilai Akhir
                      </p>
                      {averagePercent !== null ? (
                        <p className="mt-0.5 text-xs text-blue-700">
                          Rata-rata rubrik: {averagePercent.toFixed(1).replace(/\.0$/, "")}/100
                        </p>
                      ) : (
                        <p className="mt-0.5 text-xs text-blue-700">
                          Lengkapi seluruh kriteria untuk menghitung nilai akhir.
                        </p>
                      )}
                    </div>
                    <p className="text-2xl font-bold text-blue-950">
                      {liveScore !== null ? `${liveScore} / ${maxScore}` : `— / ${maxScore}`}
                    </p>
                  </div>
                </output>

                <div>
                  <label className="block text-sm font-medium text-slate-800" htmlFor={feedbackId}>
                    Umpan Balik untuk Mahasiswa (opsional)
                  </label>
                  <textarea
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    id={feedbackId}
                    maxLength={5000}
                    onChange={(event) => {
                      setError(null);
                      setFeedback(event.target.value);
                    }}
                    placeholder="Tulis catatan evaluasi atau saran perbaikan untuk mahasiswa..."
                    rows={4}
                    value={feedback}
                  />
                </div>

                {error ? (
                  <p
                    className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                    role="alert"
                  >
                    {error}
                  </p>
                ) : null}
              </div>

              <footer className="flex items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50/70 px-6 py-4">
                <button
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={isPending}
                  onClick={closeDrawer}
                  type="button"
                >
                  Batal
                </button>
                <button
                  className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={isPending}
                  type="submit"
                >
                  {isPending ? "Menyimpan..." : isGraded ? "Perbarui Nilai" : "Simpan Nilai"}
                </button>
              </footer>
            </form>
          </>
        ) : null}
      </dialog>
    </>
  );
}
