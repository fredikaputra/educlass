import { ArrowLeft, CalendarPlus, Clock, FileText, Users } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { UserRole } from "@/src/generated/prisma/client";
import { getGoogleCalendarUrl } from "@/src/lib/calendar";
import { getCurrentUserProfile } from "@/src/lib/current-user";
import { prisma } from "@/src/lib/prisma";
import { getSubmissionStatus } from "@/src/lib/submission-status";
import { GradingDrawer } from "./_components/grading-drawer";
import { PdfUploadForm } from "./_components/pdf-upload-form";
import { SubmissionStatusBadge } from "./_components/submission-status-badge";
import { ViewSubmissionPdfButton } from "./_components/view-submission-pdf-button";
import AssignmentDetailLoading from "./loading";

type AssignmentDetailPageProps = {
  params: Promise<{ courseId: string; assignmentId: string }>;
};

const dateTimeFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
  timeZoneName: "short",
});

export default function AssignmentDetailPage({ params }: AssignmentDetailPageProps) {
  return (
    <Suspense fallback={<AssignmentDetailLoading />}>
      <AssignmentDetailContent params={params} />
    </Suspense>
  );
}

async function AssignmentDetailContent({ params }: AssignmentDetailPageProps) {
  const profile = await getCurrentUserProfile();
  const { courseId, assignmentId } = await params;

  const assignment = await prisma.assignment.findFirst({
    where: {
      id: assignmentId,
      courseId,
    },
    include: {
      course: {
        select: {
          id: true,
          title: true,
          code: true,
          lecturerId: true,
          lecturer: {
            select: { fullName: true },
          },
        },
      },
    },
  });

  if (!assignment) {
    notFound();
  }

  const isLecturer = profile.role === UserRole.LECTURER;

  if (isLecturer && assignment.course.lecturerId !== profile.id) {
    notFound();
  }

  if (!isLecturer) {
    const enrollment = await prisma.enrollment.findUnique({
      where: {
        courseId_studentId: {
          courseId: assignment.course.id,
          studentId: profile.id,
        },
      },
      select: { id: true },
    });

    if (!enrollment) {
      notFound();
    }
  }

  const rubricCriteria = Array.isArray(assignment.rubricJson)
    ? assignment.rubricJson.filter((item): item is string => typeof item === "string")
    : [];

  const calendarUrl = getGoogleCalendarUrl({
    title: assignment.title,
    dueDate: assignment.dueDate,
    description: assignment.instructions,
    courseCode: assignment.course.code,
    courseTitle: assignment.course.title,
  });

  return (
    <section aria-labelledby="assignment-detail-heading" className="space-y-8">
      <div>
        <Link
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-slate-950"
          href={`/courses/${assignment.course.id}`}
        >
          <ArrowLeft aria-hidden="true" size={16} />
          Kembali ke {assignment.course.title}
        </Link>
      </div>

      <header className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                {assignment.course.code}
              </span>
              <span className="inline-flex items-center rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                Nilai maks: {assignment.maxScore}
              </span>
            </div>

            <h1
              className="mt-3 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl"
              id="assignment-detail-heading"
            >
              {assignment.title}
            </h1>

            <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Clock aria-hidden="true" size={14} />
              Tenggat: {dateTimeFormatter.format(assignment.dueDate)} • Dosen:{" "}
              {assignment.course.lecturer.fullName}
            </p>
          </div>

          <a
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-950"
            href={calendarUrl}
            rel="noopener noreferrer"
            target="_blank"
          >
            <CalendarPlus aria-hidden="true" size={15} />
            Tambah ke Google Calendar
          </a>
        </div>

        <div className="mt-5 border-t border-slate-100 pt-5">
          <h2 className="text-sm font-semibold text-slate-900">Instruksi</h2>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
            {assignment.instructions}
          </p>
        </div>

        {rubricCriteria.length > 0 ? (
          <div className="mt-5 border-t border-slate-100 pt-5">
            <h2 className="text-sm font-semibold text-slate-900">
              Rubrik Penilaian ({rubricCriteria.length} kriteria • bobot sama)
            </h2>
            <ul className="mt-2.5 flex flex-wrap gap-2">
              {rubricCriteria.map((criterion, index) => (
                <li
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
                  key={`${assignment.id}-rubric-${index}`}
                >
                  {criterion}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </header>

      {isLecturer ? (
        <LecturerSubmissionRoster
          assignmentId={assignment.id}
          courseId={assignment.course.id}
          dueDate={assignment.dueDate}
          maxScore={assignment.maxScore}
          rubricCriteria={rubricCriteria}
        />
      ) : (
        <StudentSubmissionSection
          assignmentId={assignment.id}
          dueDate={assignment.dueDate}
          maxScore={assignment.maxScore}
          rubricCriteria={rubricCriteria}
          studentId={profile.id}
        />
      )}
    </section>
  );
}

async function StudentSubmissionSection({
  assignmentId,
  studentId,
  dueDate,
  maxScore,
  rubricCriteria,
}: {
  assignmentId: string;
  studentId: string;
  dueDate: Date;
  maxScore: number;
  rubricCriteria: string[];
}) {
  const submission = await prisma.submission.findUnique({
    where: {
      assignmentId_studentId: {
        assignmentId,
        studentId,
      },
    },
    select: {
      id: true,
      fileName: true,
      notes: true,
      score: true,
      rubricScoresJson: true,
      feedback: true,
      submittedAt: true,
      gradedAt: true,
    },
  });

  const computedStatus = submission
    ? getSubmissionStatus({
        submittedAt: submission.submittedAt,
        dueDate,
        gradedAt: submission.gradedAt,
      })
    : "NOT_SUBMITTED";

  const rubricScores = Array.isArray(submission?.rubricScoresJson)
    ? submission.rubricScoresJson.filter((item): item is number => typeof item === "number")
    : [];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-950">Status Pengumpulan Anda</h2>
          <SubmissionStatusBadge status={computedStatus} />
        </div>

        {submission ? (
          <div className="mt-4 space-y-4 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="inline-flex items-center gap-2 text-sm font-medium text-slate-900">
                  <FileText aria-hidden="true" className="text-blue-600" size={16} />
                  {submission.fileName}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Dikumpulkan pada {dateTimeFormatter.format(submission.submittedAt)}
                </p>
              </div>

              <ViewSubmissionPdfButton
                fileName={submission.fileName}
                submissionId={submission.id}
              />
            </div>

            {submission.notes ? (
              <div className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
                <span className="font-semibold text-slate-900">Catatan Anda: </span>
                {submission.notes}
              </div>
            ) : null}

            {submission.gradedAt ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-emerald-950">Hasil Penilaian</p>
                  <p className="text-lg font-bold text-emerald-700">
                    {submission.score ?? 0} / {maxScore}
                  </p>
                </div>

                {rubricScores.length > 0 && rubricScores.length === rubricCriteria.length ? (
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {rubricCriteria.map((criterion, index) => (
                      <li
                        className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-xs font-medium text-slate-700"
                        key={`grade-criterion-${index}`}
                      >
                        <span>{criterion}</span>
                        <span className="font-semibold text-slate-950">
                          {rubricScores[index]}/100
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}

                {submission.feedback ? (
                  <p className="text-sm text-emerald-950">
                    <span className="font-semibold">Umpan balik dosen: </span>
                    {submission.feedback}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-600">
            Anda belum mengumpulkan file PDF untuk tugas ini.
          </p>
        )}
      </div>

      <PdfUploadForm
        assignmentId={assignmentId}
        hasExistingSubmission={Boolean(submission)}
        isLocked={Boolean(submission?.gradedAt)}
      />
    </div>
  );
}

async function LecturerSubmissionRoster({
  assignmentId,
  courseId,
  dueDate,
  maxScore,
  rubricCriteria,
}: {
  assignmentId: string;
  courseId: string;
  dueDate: Date;
  maxScore: number;
  rubricCriteria: string[];
}) {
  const [enrollments, submissions] = await Promise.all([
    prisma.enrollment.findMany({
      where: { courseId },
      include: {
        student: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
      },
      orderBy: {
        student: { fullName: "asc" },
      },
    }),
    prisma.submission.findMany({
      where: { assignmentId },
      select: {
        id: true,
        studentId: true,
        fileName: true,
        notes: true,
        score: true,
        rubricScoresJson: true,
        feedback: true,
        submittedAt: true,
        gradedAt: true,
      },
    }),
  ]);

  const submissionsByStudentId = new Map(
    submissions.map((submission) => [submission.studentId, submission]),
  );

  const submittedCount = enrollments.filter((entry) =>
    submissionsByStudentId.has(entry.student.id),
  ).length;
  const gradedCount = enrollments.filter((entry) =>
    Boolean(submissionsByStudentId.get(entry.student.id)?.gradedAt),
  ).length;
  const notSubmittedCount = enrollments.length - submittedCount;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-950">Daftar Pengumpulan Mahasiswa</h2>
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 ring-1 ring-slate-200">
            <Users aria-hidden="true" size={13} />
            {enrollments.length} terdaftar
          </span>
          <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-blue-700">
            {submittedCount} mengumpulkan
          </span>
          <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-emerald-700">
            {gradedCount} dinilai
          </span>
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700">
            {notSubmittedCount} belum mengumpulkan
          </span>
        </div>
      </div>

      {enrollments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-600">
          Belum ada mahasiswa yang terdaftar di mata kuliah ini.
        </div>
      ) : (
        <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {enrollments.map(({ student }) => {
            const submission = submissionsByStudentId.get(student.id);
            const initialRubricScores = Array.isArray(submission?.rubricScoresJson)
              ? submission.rubricScoresJson.filter(
                  (item): item is number => typeof item === "number",
                )
              : null;
            const status = submission
              ? getSubmissionStatus({
                  submittedAt: submission.submittedAt,
                  dueDate,
                  gradedAt: submission.gradedAt,
                })
              : "NOT_SUBMITTED";

            return (
              <div
                className="flex flex-wrap items-center justify-between gap-4 p-5"
                key={student.id}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <p className="font-semibold text-slate-950">{student.fullName}</p>
                    <SubmissionStatusBadge status={status} />
                    {submission?.gradedAt ? (
                      <span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                        Nilai: {submission.score ?? 0}/{maxScore}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs text-slate-500">{student.email}</p>

                  {submission ? (
                    <div className="pt-1 text-xs text-slate-600">
                      <span>
                        File:{" "}
                        <strong className="font-medium text-slate-800">
                          {submission.fileName}
                        </strong>{" "}
                        • {dateTimeFormatter.format(submission.submittedAt)}
                      </span>
                      {submission.notes ? (
                        <p className="mt-1 text-slate-600">Catatan: {submission.notes}</p>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                {submission ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <ViewSubmissionPdfButton
                      fileName={submission.fileName}
                      submissionId={submission.id}
                    />
                    <GradingDrawer
                      fileName={submission.fileName}
                      initialFeedback={submission.feedback}
                      initialRubricScores={initialRubricScores}
                      isGraded={Boolean(submission.gradedAt)}
                      maxScore={maxScore}
                      rubricCriteria={rubricCriteria}
                      studentEmail={student.email}
                      studentName={student.fullName}
                      studentNotes={submission.notes}
                      submissionId={submission.id}
                    />
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
