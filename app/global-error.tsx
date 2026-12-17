"use client";

import "./globals.css";

import { AlertTriangle, RefreshCw } from "lucide-react";
import { useEffect } from "react";

function getErrorDigest(error: unknown): string | null {
  if (error instanceof Error && "digest" in error && typeof error.digest === "string") {
    return error.digest;
  }

  return null;
}

export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = getErrorDigest(error);

  return (
    <html lang="id">
      <body className="min-h-dvh bg-slate-50 text-slate-900 antialiased">
        <title>Terjadi Kesalahan | EduClass</title>
        <main className="flex min-h-dvh items-center justify-center px-4 py-12">
          <section
            aria-labelledby="global-error-heading"
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm"
          >
            <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-red-50 text-red-600">
              <AlertTriangle aria-hidden="true" size={24} />
            </span>
            <h1
              className="mt-4 text-2xl font-semibold tracking-tight text-slate-950"
              id="global-error-heading"
            >
              Terjadi kesalahan
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Terjadi gangguan pada sistem. Silakan muat ulang halaman untuk melanjutkan.
            </p>
            {digest ? (
              <p className="mt-3 rounded-lg bg-slate-100 px-3 py-1.5 font-mono text-xs text-slate-600">
                Kode referensi: {digest}
              </p>
            ) : null}
            <div className="mt-6 flex justify-center">
              <button
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                onClick={() => retry()}
                type="button"
              >
                <RefreshCw aria-hidden="true" size={15} />
                Coba Lagi
              </button>
            </div>
          </section>
        </main>
      </body>
    </html>
  );
}
