"use client";

import { LoaderCircle, LogOut } from "lucide-react";
import { useFormStatus } from "react-dom";

export function SignOutButton() {
  const { pending } = useFormStatus();
  const Icon = pending ? LoaderCircle : LogOut;

  return (
    <button
      aria-busy={pending}
      className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-70"
      disabled={pending}
      type="submit"
    >
      <Icon aria-hidden="true" className={pending ? "animate-spin" : undefined} size={16} />
      Keluar
    </button>
  );
}
