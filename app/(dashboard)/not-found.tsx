import { SearchX } from "lucide-react";
import Link from "next/link";

export default function DashboardNotFound() {
  return (
    <section
      aria-labelledby="dashboard-not-found-heading"
      className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm"
    >
      <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-blue-50 text-blue-700">
        <SearchX aria-hidden="true" size={24} />
      </span>
      <h1
        className="mt-4 text-xl font-semibold tracking-tight text-slate-950"
        id="dashboard-not-found-heading"
      >
        Data tidak ditemukan
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">
        Mata kuliah atau tugas yang Anda cari tidak tersedia atau Anda tidak memiliki akses.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        <Link
          className="inline-flex items-center rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          href="/courses"
        >
          Kembali ke Mata Kuliah
        </Link>
        <Link
          className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-950"
          href="/"
        >
          Ke Dashboard
        </Link>
      </div>
    </section>
  );
}
