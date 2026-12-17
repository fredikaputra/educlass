"use client";

import { ArrowRight, Check, Copy, FileText, Lock, RefreshCw, Users } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";

import { disableCourseJoinCode, regenerateCourseJoinCode } from "@/src/actions/courses";

export type CourseCardItem = {
  id: string;
  title: string;
  code: string;
  joinCode: string | null;
  description: string | null;
  lecturerName: string;
  studentCount: number;
  assignmentCount: number;
};

type CourseCardProps = {
  course: CourseCardItem;
  isLecturer: boolean;
};

export function CourseCard({ course, isLecturer }: CourseCardProps) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function handleCopyCode() {
    if (!course.joinCode) return;

    try {
      await navigator.clipboard.writeText(course.joinCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Gagal menyalin kode gabung.");
    }
  }

  function handleDisableCode() {
    setError(null);
    startTransition(async () => {
      const result = await disableCourseJoinCode(course.id);
      if (!result.ok) {
        setError(result.error);
      }
    });
  }

  function handleRegenerateCode() {
    setError(null);
    startTransition(async () => {
      const result = await regenerateCourseJoinCode(course.id);
      if (!result.ok) {
        setError(result.error);
      }
    });
  }

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300">
      <div>
        <div className="flex items-start justify-between gap-3">
          <span className="inline-flex items-center rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
            {course.code}
          </span>
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1" title="Mahasiswa terdaftar">
              <Users aria-hidden="true" size={14} />
              {course.studentCount}
            </span>
            <span className="inline-flex items-center gap-1" title="Jumlah tugas">
              <FileText aria-hidden="true" size={14} />
              {course.assignmentCount}
            </span>
          </div>
        </div>

        <h2 className="mt-3 text-lg font-semibold tracking-tight text-slate-950">
          <Link className="hover:text-blue-700 hover:underline" href={`/courses/${course.id}`}>
            {course.title}
          </Link>
        </h2>

        {!isLecturer ? (
          <p className="mt-1 text-xs font-medium text-slate-500">Dosen: {course.lecturerName}</p>
        ) : null}

        {course.description ? (
          <p className="mt-2 line-clamp-2 text-sm text-slate-600">{course.description}</p>
        ) : (
          <p className="mt-2 text-sm italic text-slate-400">Belum ada deskripsi mata kuliah.</p>
        )}
      </div>

      {isLecturer ? (
        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-500">Kode gabung:</span>
              {course.joinCode ? (
                <button
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-semibold text-slate-900 transition hover:bg-slate-100"
                  onClick={handleCopyCode}
                  title="Salin kode gabung"
                  type="button"
                >
                  {course.joinCode}
                  {copied ? (
                    <Check aria-hidden="true" className="text-emerald-600" size={13} />
                  ) : (
                    <Copy aria-hidden="true" className="text-slate-500" size={13} />
                  )}
                  <span className="sr-only">{copied ? "Tersalin" : "Salin kode"}</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-xs font-medium text-slate-500">
                  <Lock aria-hidden="true" size={12} />
                  Nonaktif
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {course.joinCode ? (
                <button
                  className="rounded-lg px-2 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
                  disabled={isPending}
                  onClick={handleDisableCode}
                  type="button"
                >
                  Tutup
                </button>
              ) : null}
              <button
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-blue-700 transition hover:bg-blue-50 disabled:opacity-50"
                disabled={isPending}
                onClick={handleRegenerateCode}
                type="button"
              >
                <RefreshCw
                  aria-hidden="true"
                  className={isPending ? "animate-spin" : ""}
                  size={12}
                />
                {course.joinCode ? "Ganti kode" : "Aktifkan"}
              </button>
            </div>
          </div>

          {error ? (
            <p className="mt-2 text-xs font-medium text-red-600" role="alert">
              {error}
            </p>
          ) : null}
        </div>
      ) : (
        <div className="mt-5 border-t border-slate-100 pt-4">
          <Link
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 transition hover:text-blue-800 hover:underline"
            href={`/courses/${course.id}`}
          >
            Buka Mata Kuliah
            <ArrowRight aria-hidden="true" size={14} />
          </Link>
        </div>
      )}
    </article>
  );
}
