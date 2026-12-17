import { AlertTriangle, CheckCircle2, CircleDashed, Clock } from "lucide-react";

import type { SubmissionStatus } from "@/src/lib/submission-status";

type BadgeStatus = SubmissionStatus | "NOT_SUBMITTED";

type SubmissionStatusBadgeProps = {
  status: BadgeStatus;
};

const statusConfig: Record<
  BadgeStatus,
  {
    label: string;
    className: string;
    Icon: typeof CheckCircle2;
  }
> = {
  GRADED: {
    label: "Sudah Dinilai",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
    Icon: CheckCircle2,
  },
  LATE: {
    label: "Terlambat",
    className: "border-rose-200 bg-rose-50 text-rose-700",
    Icon: AlertTriangle,
  },
  SUBMITTED: {
    label: "Terkumpul",
    className: "border-blue-200 bg-blue-50 text-blue-700",
    Icon: Clock,
  },
  NOT_SUBMITTED: {
    label: "Belum Mengumpulkan",
    className: "border-slate-200 bg-slate-100 text-slate-600",
    Icon: CircleDashed,
  },
};

export function SubmissionStatusBadge({ status }: SubmissionStatusBadgeProps) {
  const { label, className, Icon } = statusConfig[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${className}`}
    >
      <Icon aria-hidden="true" size={13} />
      {label}
    </span>
  );
}
