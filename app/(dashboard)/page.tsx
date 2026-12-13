import { UserRole } from "@/src/generated/prisma/client";
import { getCurrentUserProfile } from "@/src/lib/current-user";
import { prisma } from "@/src/lib/prisma";
import { DashboardOverview } from "./_components/dashboard-overview";

export default async function DashboardPage() {
  const profile = await getCurrentUserProfile();
  const metrics =
    profile.role === UserRole.LECTURER
      ? await getLecturerMetrics(profile.id)
      : await getStudentMetrics(profile.id);

  return <DashboardOverview metrics={metrics} userRole={profile.role} />;
}

async function getLecturerMetrics(lecturerId: string) {
  const submissionFilter = {
    assignment: {
      is: {
        course: {
          is: { lecturerId },
        },
      },
    },
  };

  const [courseCount, pendingCount, gradedCount] = await Promise.all([
    prisma.course.count({ where: { lecturerId } }),
    prisma.submission.count({
      where: { ...submissionFilter, gradedAt: null },
    }),
    prisma.submission.count({
      where: { ...submissionFilter, gradedAt: { not: null } },
    }),
  ]);

  return { courseCount, pendingCount, gradedCount };
}

async function getStudentMetrics(studentId: string) {
  const [courseCount, pendingCount, gradedCount] = await Promise.all([
    prisma.enrollment.count({ where: { studentId } }),
    prisma.assignment.count({
      where: {
        course: {
          is: {
            enrollments: {
              some: { studentId },
            },
          },
        },
        submissions: {
          none: { studentId },
        },
      },
    }),
    prisma.submission.count({
      where: {
        studentId,
        gradedAt: { not: null },
      },
    }),
  ]);

  return { courseCount, pendingCount, gradedCount };
}
