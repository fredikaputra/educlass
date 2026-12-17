"use client";

import { FileText, LoaderCircle } from "lucide-react";
import { useLayoutEffect, useState, useTransition } from "react";

import { getSubmissionFileUrl } from "@/src/actions/submissions";

type ViewSubmissionPdfButtonProps = {
  submissionId: string;
  fileName: string;
};

export function ViewSubmissionPdfButton({ submissionId, fileName }: ViewSubmissionPdfButtonProps) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useLayoutEffect(() => {
    return () => {
      setError(null);
    };
  }, []);

  function handleViewPdf() {
    setError(null);

    startTransition(async () => {
      try {
        const result = await getSubmissionFileUrl(submissionId);
        if (!result.ok) {
          setError(result.error);
          return;
        }

        window.open(result.data.signedUrl, "_blank", "noopener,noreferrer");
      } catch {
        setError("Gagal membuka pratinjau file PDF.");
      }
    });
  }

  return (
    <div className="space-y-1.5">
      <button
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isPending}
        onClick={handleViewPdf}
        title={fileName}
        type="button"
      >
        {isPending ? (
          <LoaderCircle aria-hidden="true" className="animate-spin" size={14} />
        ) : (
          <FileText aria-hidden="true" size={14} />
        )}
        {isPending ? "Memuat PDF..." : "Lihat PDF"}
      </button>

      {error ? (
        <p className="text-xs font-medium text-red-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
