"use client";

import { Plus, X } from "lucide-react";
import { useState, useTransition } from "react";

import { createCourse } from "@/src/actions/courses";

export function CreateCourseModal() {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const form = event.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const result = await createCourse(formData);
      if (!result.ok) {
        setError(result.error);
        return;
      }

      form.reset();
      setOpen(false);
    });
  }

  return (
    <>
      <button
        className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
        type="button"
      >
        <Plus aria-hidden="true" size={16} />
        Buat Mata Kuliah
      </button>

      {open ? (
        <div
          aria-labelledby="create-course-title"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          role="dialog"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg font-semibold text-slate-950" id="create-course-title">
                Buat Mata Kuliah Baru
              </h2>
              <button
                aria-label="Tutup modal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                onClick={() => setOpen(false)}
                type="button"
              >
                <X aria-hidden="true" size={18} />
              </button>
            </div>

            <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
              <div>
                <label className="block text-sm font-medium text-slate-700" htmlFor="course-title">
                  Nama Mata Kuliah
                </label>
                <input
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  id="course-title"
                  name="title"
                  placeholder="Contoh: Algoritma dan Struktur Data"
                  required
                  type="text"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700" htmlFor="course-code">
                  Kode Mata Kuliah
                </label>
                <input
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm uppercase text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  id="course-code"
                  maxLength={8}
                  name="code"
                  placeholder="Contoh: CS101"
                  required
                  type="text"
                />
              </div>

              <div>
                <label
                  className="block text-sm font-medium text-slate-700"
                  htmlFor="course-description"
                >
                  Deskripsi (opsional)
                </label>
                <textarea
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  id="course-description"
                  name="description"
                  placeholder="Ringkasan singkat materi perkuliahan..."
                  rows={3}
                />
              </div>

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
                  onClick={() => setOpen(false)}
                  type="button"
                >
                  Batal
                </button>
                <button
                  className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
                  disabled={isPending}
                  type="submit"
                >
                  {isPending ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
