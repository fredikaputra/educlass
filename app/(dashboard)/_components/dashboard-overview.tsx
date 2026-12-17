import { ArrowRight, BookOpen, BookOpenCheck, ClipboardCheck, ClipboardList } from "lucide-react";
import Link from "next/link";
import type { UserRole } from "@/src/generated/prisma/client";

type DashboardOverviewProps = {
  userRole: UserRole;
  metrics: {
    courseCount: number;
    pendingCount: number;
    gradedCount: number;
  };
};

export function DashboardOverview({ userRole, metrics }: DashboardOverviewProps) {
  const cards =
    userRole === "LECTURER"
      ? [
          { label: "Mata kuliah", value: metrics.courseCount, icon: BookOpenCheck },
          { label: "Menunggu penilaian", value: metrics.pendingCount, icon: ClipboardList },
          { label: "Sudah dinilai", value: metrics.gradedCount, icon: ClipboardCheck },
        ]
      : [
          { label: "Mata kuliah diikuti", value: metrics.courseCount, icon: BookOpenCheck },
          { label: "Belum dikumpulkan", value: metrics.pendingCount, icon: ClipboardList },
          { label: "Sudah dinilai", value: metrics.gradedCount, icon: ClipboardCheck },
        ];

  return (
    <section aria-labelledby="dashboard-heading">
      <div className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950" id="dashboard-heading">
          Dashboard
        </h1>
        <p className="mt-2 text-sm text-slate-600">Pantau aktivitas perkuliahan Anda.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map(({ icon: Icon, label, value }) => (
          <article
            aria-labelledby={`metric-${label}`}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            key={label}
          >
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-sm font-medium text-slate-600" id={`metric-${label}`}>
                {label}
              </h2>
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">
                <Icon aria-hidden="true" size={19} />
              </span>
            </div>
            <p className="mt-5 text-3xl font-semibold tracking-tight text-slate-950">{value}</p>
          </article>
        ))}
      </div>

      {metrics.courseCount === 0 ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-blue-50 text-blue-700">
            <BookOpen aria-hidden="true" size={22} />
          </span>
          <h2 className="mt-4 text-base font-semibold text-slate-950">
            {userRole === "LECTURER"
              ? "Belum ada mata kuliah aktif"
              : "Belum bergabung ke mata kuliah"}
          </h2>
          <p className="mt-1 max-w-md text-sm text-slate-600">
            {userRole === "LECTURER"
              ? "Mulai dengan membuat mata kuliah pertama untuk membagikan kode gabung, membuat tugas, dan menilai pengumpulan."
              : "Masukkan kode gabung 6 karakter dari dosen Anda di halaman Mata Kuliah untuk mulai mengerjakan tugas."}
          </p>
          <Link
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
            href="/courses"
          >
            {userRole === "LECTURER" ? "Buat Mata Kuliah" : "Gabung Mata Kuliah"}
            <ArrowRight aria-hidden="true" size={15} />
          </Link>
        </div>
      ) : (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <h2 className="text-sm font-semibold text-slate-950">
              {userRole === "LECTURER"
                ? "Kelola mata kuliah & penilaian"
                : "Lihat mata kuliah & tugas"}
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              {userRole === "LECTURER"
                ? "Buka daftar mata kuliah untuk membuat tugas baru atau memeriksa pengumpulan mahasiswa."
                : "Buka mata kuliah untuk melihat tenggat waktu, mengunduh detail tugas, dan mengunggah PDF jawaban."}
            </p>
          </div>
          <Link
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700"
            href="/courses"
          >
            {userRole === "LECTURER" ? "Kelola Mata Kuliah" : "Lihat Mata Kuliah & Tugas"}
            <ArrowRight aria-hidden="true" size={14} />
          </Link>
        </div>
      )}
    </section>
  );
}
