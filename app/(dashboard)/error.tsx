"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

function getErrorDigest(error: unknown): string | null {
  if (error instanceof Error && "digest" in error && typeof error.digest === "string") {
    return error.digest;
  }

  return null;
}

export default function DashboardError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = getErrorDigest(error);

  return (
    <section
      aria-labelledby="dashboard-error-heading"
      className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm"
    >
      <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-red-50 text-red-600">
        <AlertTriangle aria-hidden="true" size={24} />
      </span>
      <h1
        className="mt-4 text-xl font-semibold tracking-tight text-slate-950"
        id="dashboard-error-heading"
      >
        Gagal memuat halaman
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">
        Terjadi kendala saat mengambil data dari server. Silakan coba lagi beberapa saat lagi.
      </p>
      {digest ? (
        <p className="mt-3 rounded-lg bg-slate-100 px-3 py-1.5 font-mono text-xs text-slate-600">
          Kode referensi: {digest}
        </p>
      ) : null}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        <button
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          onClick={() => retry()}
          type="button"
        >
          <RefreshCw aria-hidden="true" size={15} />
          Coba Lagi
        </button>
        <Link
          className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-950"
          href="/"
        >
          Kembali ke Dashboard
        </Link>
      </div>
    </section>
  );
}
