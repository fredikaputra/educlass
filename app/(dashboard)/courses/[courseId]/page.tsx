import {
  ArrowLeft,
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  Users,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { UserRole } from "@/src/generated/prisma/client";
import { getGoogleCalendarUrl } from "@/src/lib/calendar";
import { getCurrentUserProfile } from "@/src/lib/current-user";
import { prisma } from "@/src/lib/prisma";
import { CreateAssignmentModal } from "./_components/create-assignment-modal";
import CourseDetailLoading from "./loading";

type CourseDetailPageProps = {
  params: Promise<{ courseId: string }>;
};

const deadlineFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
  timeZoneName: "short",
});

export default function CourseDetailPage({ params }: CourseDetailPageProps) {
  return (
    <Suspense fallback={<CourseDetailLoading />}>
      <CourseDetailContent params={params} />
    </Suspense>
  );
}

async function CourseDetailContent({ params }: CourseDetailPageProps) {
  const profile = await getCurrentUserProfile();
  const { courseId } = await params;

  const course = await prisma.course.findUnique({
    where: { id: courseId },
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
      assignments: {
        orderBy: { dueDate: "asc" },
        include: {
          _count: {
            select: { submissions: true },
          },
          submissions: {
            where: { studentId: profile.id },
            select: {
              id: true,
              score: true,
              submittedAt: true,
              gradedAt: true,
            },
          },
        },
      },
    },
  });

  if (!course) {
    notFound();
  }

  const isLecturer = profile.role === UserRole.LECTURER;

  if (isLecturer && course.lecturerId !== profile.id) {
    notFound();
  }

  if (!isLecturer) {
    const enrollment = await prisma.enrollment.findUnique({
      where: {
        courseId_studentId: {
          courseId: course.id,
          studentId: profile.id,
        },
      },
      select: { id: true },
    });

    if (!enrollment) {
      notFound();
    }
  }

  return (
    <section aria-labelledby="course-detail-heading" className="space-y-8">
      <div>
        <Link
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-slate-950"
          href="/courses"
        >
          <ArrowLeft aria-hidden="true" size={16} />
          Kembali ke Mata Kuliah
        </Link>
      </div>

      <header className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                {course.code}
              </span>
              {isLecturer && course.joinCode ? (
                <span className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-semibold text-slate-700">
                  Kode gabung: {course.joinCode}
                </span>
              ) : null}
            </div>

            <h1
              className="mt-3 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl"
              id="course-detail-heading"
            >
              {course.title}
            </h1>

            {course.description ? (
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{course.description}</p>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-medium text-slate-500">
              <span>Dosen: {course.lecturer.fullName}</span>
              <span className="inline-flex items-center gap-1.5">
                <Users aria-hidden="true" size={14} />
                {course._count.enrollments} mahasiswa
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FileText aria-hidden="true" size={14} />
                {course._count.assignments} tugas
              </span>
            </div>
          </div>

          {isLecturer ? <CreateAssignmentModal courseId={course.id} /> : null}
        </div>
      </header>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-950">Daftar Tugas</h2>

        {course.assignments.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-blue-50 text-blue-700">
              <ClipboardList aria-hidden="true" size={22} />
            </span>
            <h3 className="mt-4 text-base font-semibold text-slate-950">Belum ada tugas</h3>
            <p className="mt-1 max-w-sm text-sm text-slate-600">
              {isLecturer
                ? "Klik tombol Buat Tugas untuk menambahkan tugas baru beserta kriteria rubrik penilaian."
                : "Dosen belum menambahkan tugas untuk mata kuliah ini."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {course.assignments.map((assignment) => {
              const rubricCriteria = Array.isArray(assignment.rubricJson)
                ? assignment.rubricJson.filter((item): item is string => typeof item === "string")
                : [];
              const studentSubmission = assignment.submissions[0];
              const calendarUrl = getGoogleCalendarUrl({
                title: assignment.title,
                dueDate: assignment.dueDate,
                description: assignment.instructions,
                courseCode: course.code,
                courseTitle: course.title,
              });

              return (
                <article
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-slate-300"
                  key={assignment.id}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-semibold tracking-tight text-slate-950">
                        <Link
                          className="hover:text-blue-700 hover:underline"
                          href={`/courses/${course.id}/assignments/${assignment.id}`}
                        >
                          {assignment.title}
                        </Link>
                      </h3>
                      <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                        <Clock aria-hidden="true" size={14} />
                        Tenggat: {deadlineFormatter.format(assignment.dueDate)}
                      </p>
                    </div>

                    <span className="inline-flex items-center rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                      Nilai maks: {assignment.maxScore}
                    </span>
                  </div>

                  <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-600">
                    {assignment.instructions}
                  </p>

                  {rubricCriteria.length > 0 ? (
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-slate-500">
                        {rubricCriteria.length} kriteria rubrik • bobot sama:
                      </span>
                      {rubricCriteria.map((criterion, index) => (
                        <span
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                          key={`${assignment.id}-rubric-${index}`}
                        >
                          {criterion}
                        </span>
                      ))}
                    </div>
                  ) : null}

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <div className="text-xs font-medium text-slate-600">
                      {isLecturer ? (
                        <span>
                          {assignment._count.submissions}/{course._count.enrollments} mahasiswa
                          mengumpulkan
                        </span>
                      ) : studentSubmission?.gradedAt !== null &&
                        studentSubmission?.gradedAt !== undefined ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-700">
                          <CheckCircle2 aria-hidden="true" size={14} />
                          Sudah dinilai ({studentSubmission.score}/{assignment.maxScore})
                        </span>
                      ) : studentSubmission ? (
                        <span className="inline-flex items-center gap-1.5 text-blue-700">
                          <CheckCircle2 aria-hidden="true" size={14} />
                          Sudah dikumpulkan
                        </span>
                      ) : (
                        <span className="text-amber-700">Belum dikumpulkan</span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-950"
                        href={calendarUrl}
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        <CalendarPlus aria-hidden="true" size={14} />
                        Tambah ke Google Calendar
                      </a>
                      <Link
                        className="inline-flex items-center rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
                        href={`/courses/${course.id}/assignments/${assignment.id}`}
                      >
                        Lihat Detail
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
