"use client";

import { Lock, Upload } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState, useTransition } from "react";

import { submitAssignment } from "@/src/actions/submissions";

const MAX_PDF_BYTES = 10 * 1024 * 1024;

type PdfUploadFormProps = {
  assignmentId: string;
  hasExistingSubmission: boolean;
  isLocked: boolean;
};

export function PdfUploadForm({
  assignmentId,
  hasExistingSubmission,
  isLocked,
}: PdfUploadFormProps) {
  const headingId = useId();
  const fileId = useId();
  const fileHelpId = useId();
  const notesId = useId();
  const errorId = useId();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useLayoutEffect(() => {
    return () => {
      setError(null);
      setSuccessMessage(null);
    };
  }, []);

  if (isLocked) {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900">
        <Lock aria-hidden="true" className="mt-0.5 shrink-0 text-emerald-700" size={18} />
        <div>
          <p className="font-semibold">Pengumpulan dikunci</p>
          <p className="mt-1 text-emerald-800">
            Tugas ini sudah dinilai sehingga pengumpulan tidak dapat diubah lagi.
          </p>
        </div>
      </div>
    );
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccessMessage(null);

    const form = event.currentTarget;
    const selectedFile = fileInputRef.current?.files?.[0];

    if (!selectedFile || selectedFile.size === 0) {
      setError("File PDF wajib dipilih.");
      fileInputRef.current?.focus();
      return;
    }

    const isPdf =
      selectedFile.type === "application/pdf" || selectedFile.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setError("Hanya file PDF yang diperbolehkan.");
      fileInputRef.current?.focus();
      return;
    }

    if (selectedFile.size > MAX_PDF_BYTES) {
      setError("Ukuran file maksimal 10 MB.");
      fileInputRef.current?.focus();
      return;
    }

    const formData = new FormData(form);
    formData.set("assignmentId", assignmentId);

    startTransition(async () => {
      const result = await submitAssignment(formData);
      if (!result.ok) {
        setError(result.error);
        return;
      }

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setNotes("");
      setSuccessMessage("Tugas berhasil dikumpulkan.");
    });
  }

  return (
    <form
      aria-labelledby={headingId}
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      noValidate
      onSubmit={handleSubmit}
    >
      <div>
        <h3 className="text-base font-semibold text-slate-950" id={headingId}>
          {hasExistingSubmission ? "Unggah Ulang Jawaban PDF" : "Kumpulkan Jawaban PDF"}
        </h3>
        <p className="mt-1 text-xs text-slate-600">
          {hasExistingSubmission
            ? "Mengunggah file baru akan menggantikan file sebelumnya selama belum dinilai."
            : "Unggah dokumen jawaban Anda dalam format PDF."}
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-800" htmlFor={fileId}>
          File PDF Tugas <span aria-hidden="true">*</span>
        </label>
        <input
          accept="application/pdf,.pdf"
          aria-describedby={error ? `${fileHelpId} ${errorId}` : fileHelpId}
          aria-invalid={Boolean(error)}
          className="mt-1.5 block w-full cursor-pointer rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-blue-700 hover:file:bg-blue-100 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          id={fileId}
          name="file"
          onChange={() => {
            setError(null);
            setSuccessMessage(null);
          }}
          ref={fileInputRef}
          required
          type="file"
        />
        <p className="mt-1.5 text-xs text-slate-500" id={fileHelpId}>
          Format PDF saja, ukuran maksimal 10 MB.
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-800" htmlFor={notesId}>
          Catatan untuk Dosen (opsional)
        </label>
        <textarea
          className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          id={notesId}
          maxLength={2000}
          name="notes"
          onChange={(event) => {
            setNotes(event.target.value);
            setSuccessMessage(null);
          }}
          placeholder="Tambahkan catatan singkat jika perlu..."
          rows={3}
          value={notes}
        />
      </div>

      {error ? (
        <p
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
          id={errorId}
          role="alert"
        >
          {error}
        </p>
      ) : null}

      {successMessage ? (
        <output className="block rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
          {successMessage}
        </output>
      ) : null}

      <div className="flex justify-end">
        <button
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isPending}
          type="submit"
        >
          <Upload aria-hidden="true" size={16} />
          {isPending
            ? "Mengunggah..."
            : hasExistingSubmission
              ? "Unggah Ulang PDF"
              : "Kumpulkan Tugas"}
        </button>
      </div>
    </form>
  );
}
