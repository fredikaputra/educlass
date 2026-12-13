import { BookOpenCheck, ClipboardCheck, ClipboardList } from "lucide-react";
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
        <h1
          className="text-3xl font-semibold tracking-tight text-slate-950"
          id="dashboard-heading"
        >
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
    </section>
  );
}
