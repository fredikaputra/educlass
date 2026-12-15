import { BookOpen } from "lucide-react";

import { UserRole } from "@/src/generated/prisma/client";
import { getCurrentUserProfile } from "@/src/lib/current-user";
import { prisma } from "@/src/lib/prisma";
import { CourseCard, type CourseCardItem } from "./_components/course-card";
import { CreateCourseModal } from "./_components/create-course-modal";
import { JoinCourseModal } from "./_components/join-course-modal";

export default async function CoursesPage() {
  const profile = await getCurrentUserProfile();
  const isLecturer = profile.role === UserRole.LECTURER;

  const rawCourses = await prisma.course.findMany({
    where: isLecturer
      ? { lecturerId: profile.id }
      : {
          enrollments: {
            some: { studentId: profile.id },
          },
        },
    include: {
      lecturer: {
        select: { fullName: true },
      },
      _count: {
        select: {
          enrollments: true,
          assignments: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const courses: CourseCardItem[] = rawCourses.map((course) => ({
    id: course.id,
    title: course.title,
    code: course.code,
    joinCode: course.joinCode,
    description: course.description,
    lecturerName: course.lecturer.fullName,
    studentCount: course._count.enrollments,
    assignmentCount: course._count.assignments,
  }));

  return (
    <section aria-labelledby="courses-heading">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1
            className="text-3xl font-semibold tracking-tight text-slate-950"
            id="courses-heading"
          >
            Mata Kuliah
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Kelola dan ikuti mata kuliah semester ini.
          </p>
        </div>

        {isLecturer ? <CreateCourseModal /> : <JoinCourseModal />}
      </div>

      {courses.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-blue-50 text-blue-700">
            <BookOpen aria-hidden="true" size={22} />
          </span>
          <h2 className="mt-4 text-base font-semibold text-slate-950">
            {isLecturer ? "Belum ada mata kuliah" : "Belum bergabung ke mata kuliah"}
          </h2>
          <p className="mt-1 max-w-sm text-sm text-slate-600">
            {isLecturer
              ? "Buat mata kuliah pertama Anda untuk mulai membagikan kode gabung dan tugas."
              : "Minta kode gabung 6 karakter dari dosen Anda lalu klik tombol Gabung Mata Kuliah."}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => (
            <CourseCard course={course} isLecturer={isLecturer} key={course.id} />
          ))}
        </div>
      )}
    </section>
  );
}
