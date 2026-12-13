import type { UserRole } from "@/src/generated/prisma/client";

type RoleBadgeProps = {
  userRole: UserRole;
};

export function RoleBadge({ userRole }: RoleBadgeProps) {
  const isLecturer = userRole === "LECTURER";

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
        isLecturer ? "bg-blue-100 text-blue-800" : "bg-violet-100 text-violet-800"
      }`}
    >
      {isLecturer ? "Dosen" : "Mahasiswa"}
    </span>
  );
}
