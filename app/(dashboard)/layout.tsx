import { BookOpenCheck, LayoutDashboard } from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";

import { signOut } from "@/src/actions/auth";
import { getCurrentUserProfile } from "@/src/lib/current-user";
import { RoleBadge } from "./_components/role-badge";
import { SignOutButton } from "./_components/sign-out-button";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<DashboardFallback />}>
      <DashboardShell>{children}</DashboardShell>
    </Suspense>
  );
}

async function DashboardShell({ children }: { children: ReactNode }) {
  const profile = await getCurrentUserProfile();

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 lg:flex">
      <aside className="border-b border-slate-800 bg-slate-950 text-white lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col">
        <div className="flex items-center gap-3 px-5 py-4 lg:px-6 lg:py-7">
          <span className="grid size-10 place-items-center rounded-xl bg-white/10 text-cyan-200">
            <BookOpenCheck aria-hidden="true" size={21} />
          </span>
          <span className="text-lg font-semibold tracking-tight">EduClass</span>
        </div>

        <nav
          aria-label="Navigasi utama"
          className="flex gap-2 overflow-x-auto px-4 pb-4 lg:flex-col"
        >
          <Link
            className="inline-flex shrink-0 items-center gap-3 rounded-xl bg-white/10 px-3 py-2.5 text-sm font-medium text-white"
            href="/"
          >
            <LayoutDashboard aria-hidden="true" size={18} />
            Ringkasan
          </Link>
        </nav>
      </aside>

      <div className="min-h-dvh min-w-0 flex-1 lg:pl-64">
        <header className="sticky top-0 z-10 flex min-h-20 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <p className="min-w-0 truncate text-sm font-semibold text-slate-950">
              {profile.fullName}
            </p>
            <RoleBadge userRole={profile.role} />
          </div>
          <form action={signOut}>
            <SignOutButton />
          </form>
        </header>

        <main className="mx-auto w-full max-w-7xl p-4 sm:p-8">{children}</main>
      </div>
    </div>
  );
}

function DashboardFallback() {
  return (
    <div aria-label="Memuat dashboard" aria-busy="true" className="min-h-dvh bg-slate-50">
      <div className="h-20 border-b border-slate-200 bg-white" />
      <main className="mx-auto max-w-7xl p-4 sm:p-8">
        <div className="h-8 w-40 animate-pulse rounded bg-slate-200" />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div className="h-36 animate-pulse rounded-2xl bg-white shadow-sm" key={item} />
          ))}
        </div>
      </main>
    </div>
  );
}
