"use client";

import { Plus, Trash2, X } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState, useTransition } from "react";

import { createAssignment } from "@/src/actions/assignments";

type CreateAssignmentModalProps = {
  courseId: string;
};

export function CreateAssignmentModal({ courseId }: CreateAssignmentModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogTitleId = useId();
  const titleId = useId();
  const instructionsId = useId();
  const maxScoreId = useId();
  const dueDateId = useId();
  const rubricHeadingId = useId();

  const [criteria, setCriteria] = useState<string[]>([""]);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    return () => dialog?.close();
  }, []);

  function openModal() {
    setError(null);
    dialogRef.current?.showModal();
  }

  function closeModal() {
    dialogRef.current?.close();
  }

  function handleCriterionChange(index: number, value: string) {
    setCriteria((prev) => prev.map((item, idx) => (idx === index ? value : item)));
  }

  function handleAddCriterion() {
    setCriteria((prev) => (prev.length >= 20 ? prev : [...prev, ""]));
  }

  function handleRemoveCriterion(index: number) {
    setCriteria((prev) => (prev.length <= 1 ? prev : prev.filter((_, idx) => idx !== index)));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const dueDateEntry = formData.get("dueDate");
    const rawDueDate = typeof dueDateEntry === "string" ? dueDateEntry : "";
    const parsedDate = new Date(rawDueDate);

    if (!rawDueDate || Number.isNaN(parsedDate.getTime())) {
      setError("Format tenggat waktu tidak valid.");
      return;
    }

    formData.set("courseId", courseId);
    formData.set("dueDate", parsedDate.toISOString());
    formData.set("rubricJson", JSON.stringify(criteria.map((item) => item.trim())));

    startTransition(async () => {
      const result = await createAssignment(formData);
      if (!result.ok) {
        setError(result.error);
        return;
      }

      form.reset();
      setCriteria([""]);
      setError(null);
      dialogRef.current?.close();
    });
  }

  return (
    <>
      <button
        className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
        onClick={openModal}
        type="button"
      >
        <Plus aria-hidden="true" size={16} />
        Buat Tugas
      </button>

      <dialog
        aria-labelledby={dialogTitleId}
        className="m-auto w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-950/50 backdrop:backdrop-blur-xs"
        ref={dialogRef}
      >
        <div className="p-6">
          <div className="flex items-center justify-between gap-4">
            <h1 className="text-lg font-semibold text-slate-950" id={dialogTitleId}>
              Buat Tugas Baru
            </h1>
            <button
              aria-label="Tutup modal"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              onClick={closeModal}
              type="button"
            >
              <X aria-hidden="true" size={18} />
            </button>
          </div>

          <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-sm font-medium text-slate-700" htmlFor={titleId}>
                Judul Tugas
              </label>
              <input
                autoFocus
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                id={titleId}
                maxLength={255}
                minLength={3}
                name="title"
                placeholder="Contoh: Analisis Kompleksitas Algoritma"
                required
                type="text"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700" htmlFor={instructionsId}>
                Instruksi Tugas
              </label>
              <textarea
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                id={instructionsId}
                name="instructions"
                placeholder="Jelaskan ketentuan pengerjaan dan format PDF yang dikumpulkan..."
                required
                rows={3}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-700" htmlFor={maxScoreId}>
                  Nilai Maksimal
                </label>
                <input
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  defaultValue={100}
                  id={maxScoreId}
                  max={1000}
                  min={1}
                  name="maxScore"
                  required
                  step={1}
                  type="number"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700" htmlFor={dueDateId}>
                  Tenggat Waktu
                </label>
                <input
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  id={dueDateId}
                  name="dueDate"
                  required
                  type="datetime-local"
                />
              </div>
            </div>

            <fieldset aria-labelledby={rubricHeadingId} className="space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <legend className="text-sm font-medium text-slate-700" id={rubricHeadingId}>
                  Kriteria Rubrik (Bobot Sama)
                </legend>
                <span className="text-xs text-slate-500">
                  Setiap kriteria dinilai 0–100 dan dirata-rata otomatis.
                </span>
              </div>

              <div className="space-y-2">
                {criteria.map((criterion, index) => (
                  <div className="flex items-center gap-2" key={index}>
                    <input
                      aria-label={`Kriteria rubrik ${index + 1}`}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                      maxLength={200}
                      onChange={(event) => handleCriterionChange(index, event.target.value)}
                      placeholder={`Kriteria ${index + 1}, contoh: Kejelasan analisis`}
                      required
                      type="text"
                      value={criterion}
                    />
                    <button
                      aria-label={`Hapus kriteria ${index + 1}`}
                      className="rounded-xl border border-slate-200 p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                      disabled={criteria.length <= 1}
                      onClick={() => handleRemoveCriterion(index)}
                      type="button"
                    >
                      <Trash2 aria-hidden="true" size={16} />
                    </button>
                  </div>
                ))}
              </div>

              <button
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={criteria.length >= 20}
                onClick={handleAddCriterion}
                type="button"
              >
                <Plus aria-hidden="true" size={14} />
                Tambah Kriteria
              </button>
            </fieldset>

            {error ? (
              <p
                className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                role="alert"
              >
                {error}
              </p>
            ) : null}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
                disabled={isPending}
                onClick={closeModal}
                type="button"
              >
                Batal
              </button>
              <button
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
                disabled={isPending}
                type="submit"
              >
                {isPending ? "Menyimpan..." : "Simpan Tugas"}
              </button>
            </div>
          </form>
        </div>
      </dialog>
    </>
  );
}
