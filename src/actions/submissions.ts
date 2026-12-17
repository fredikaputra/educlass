"use server";

import { randomUUID } from "node:crypto";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { UserRole } from "@/src/generated/prisma/client";
import { getCurrentUserProfile } from "@/src/lib/current-user";
import {
  calculateEqualWeightScore,
  MAX_CRITERION_SCORE,
  MIN_CRITERION_SCORE,
} from "@/src/lib/grading";
import { prisma } from "@/src/lib/prisma";
import { createAdminClient } from "@/src/lib/supabase/admin";
import type { ActionResult } from "./courses";

const SUBMISSIONS_BUCKET = "submissions";
const MAX_PDF_BYTES = 10 * 1024 * 1024;
const SIGNED_URL_TTL_SECONDS = 300;
const PDF_MAGIC_BYTES = [0x25, 0x50, 0x44, 0x46, 0x2d] as const;

const submitMetadataSchema = z.object({
  assignmentId: z.string().trim().min(1, "Tugas tidak valid."),
  notes: z
    .string()
    .trim()
    .max(2000, "Catatan maksimal 2000 karakter.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
});

export type GradeSubmissionInput = {
  submissionId: string;
  criterionScores: number[];
  feedback?: string | null;
};

const gradeSubmissionSchema = z.object({
  submissionId: z.string().trim().min(1, "Pengumpulan tidak valid."),
  criterionScores: z
    .array(
      z
        .number("Setiap nilai kriteria harus berupa angka 0–100.")
        .finite("Setiap nilai kriteria harus berupa angka 0–100.")
        .min(MIN_CRITERION_SCORE, "Setiap nilai kriteria harus antara 0 dan 100.")
        .max(MAX_CRITERION_SCORE, "Setiap nilai kriteria harus antara 0 dan 100."),
    )
    .min(1, "Minimal 1 nilai kriteria wajib diisi."),
  feedback: z
    .string()
    .trim()
    .max(5000, "Umpan balik maksimal 5000 karakter.")
    .nullish()
    .transform((value) => (value && value.length > 0 ? value : null)),
});

function getFormText(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function hasPdfMagicHeader(bytes: Uint8Array): boolean {
  if (bytes.length < PDF_MAGIC_BYTES.length) {
    return false;
  }

  return PDF_MAGIC_BYTES.every((expectedByte, index) => bytes[index] === expectedByte);
}

function sanitizeFileName(rawName: string): string {
  const baseName = path.basename(rawName).trim();
  const cleaned = baseName.replace(/[^a-zA-Z0-9._-]/g, "_").replace(/^_+/, "");
  const withExtension = cleaned.toLowerCase().endsWith(".pdf")
    ? cleaned
    : `${cleaned || "submission"}.pdf`;

  if (withExtension.length <= 120) {
    return withExtension;
  }

  const stem = withExtension.slice(0, -4).slice(0, 116);
  return `${stem}.pdf`;
}

export async function submitAssignment(
  formData: FormData,
): Promise<ActionResult<{ id: string; fileName: string }>> {
  const profile = await getCurrentUserProfile();

  if (profile.role !== UserRole.STUDENT) {
    return { ok: false, error: "Hanya mahasiswa yang dapat mengumpulkan tugas." };
  }

  const rawNotes = formData.get("notes");
  const parsed = submitMetadataSchema.safeParse({
    assignmentId: getFormText(formData, "assignmentId"),
    notes: typeof rawNotes === "string" ? rawNotes : undefined,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data pengumpulan tidak valid.",
    };
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "File PDF wajib dipilih." };
  }

  if (file.type !== "application/pdf") {
    return { ok: false, error: "Hanya file PDF yang diperbolehkan." };
  }

  if (file.size > MAX_PDF_BYTES) {
    return { ok: false, error: "Ukuran file maksimal 10 MB." };
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_PDF_BYTES) {
    return { ok: false, error: "Ukuran file maksimal 10 MB." };
  }

  if (!hasPdfMagicHeader(bytes)) {
    return {
      ok: false,
      error: "File tidak valid. Pastikan file adalah dokumen PDF yang benar.",
    };
  }

  const assignment = await prisma.assignment.findUnique({
    where: { id: parsed.data.assignmentId },
    select: { id: true, courseId: true },
  });

  if (!assignment) {
    return { ok: false, error: "Tugas tidak ditemukan." };
  }

  const enrollment = await prisma.enrollment.findUnique({
    where: {
      courseId_studentId: {
        courseId: assignment.courseId,
        studentId: profile.id,
      },
    },
    select: { id: true },
  });

  if (!enrollment) {
    return { ok: false, error: "Anda tidak terdaftar pada mata kuliah ini." };
  }

  const existingSubmission = await prisma.submission.findUnique({
    where: {
      assignmentId_studentId: {
        assignmentId: assignment.id,
        studentId: profile.id,
      },
    },
    select: { id: true, fileUrl: true, gradedAt: true },
  });

  if (existingSubmission?.gradedAt !== null && existingSubmission?.gradedAt !== undefined) {
    return {
      ok: false,
      error: "Tugas yang sudah dinilai tidak dapat diunggah ulang.",
    };
  }

  const safeFileName = sanitizeFileName(file.name);
  const storagePath = `${profile.id}/${assignment.id}/${randomUUID()}-${safeFileName}`;
  const supabase = createAdminClient();

  const { error: uploadError } = await supabase.storage
    .from(SUBMISSIONS_BUCKET)
    .upload(storagePath, bytes, {
      contentType: "application/pdf",
      upsert: false,
    });

  if (uploadError) {
    return {
      ok: false,
      error: "Gagal mengunggah file PDF ke penyimpanan. Silakan coba lagi.",
    };
  }

  let savedSubmission: { id: string; fileName: string };

  try {
    savedSubmission = await prisma.submission.upsert({
      where: {
        assignmentId_studentId: {
          assignmentId: assignment.id,
          studentId: profile.id,
        },
      },
      update: {
        fileUrl: storagePath,
        fileName: safeFileName,
        notes: parsed.data.notes,
        submittedAt: new Date(),
      },
      create: {
        assignmentId: assignment.id,
        studentId: profile.id,
        fileUrl: storagePath,
        fileName: safeFileName,
        notes: parsed.data.notes,
      },
      select: {
        id: true,
        fileName: true,
      },
    });
  } catch (error) {
    await supabase.storage
      .from(SUBMISSIONS_BUCKET)
      .remove([storagePath])
      .catch(() => undefined);
    throw error;
  }

  if (existingSubmission?.fileUrl && existingSubmission.fileUrl !== storagePath) {
    await supabase.storage
      .from(SUBMISSIONS_BUCKET)
      .remove([existingSubmission.fileUrl])
      .catch(() => undefined);
  }

  revalidatePath(`/courses/${assignment.courseId}/assignments/${assignment.id}`);
  revalidatePath(`/courses/${assignment.courseId}`);
  revalidatePath("/");

  return { ok: true, data: savedSubmission };
}

export async function getSubmissionFileUrl(
  submissionId: string,
): Promise<ActionResult<{ signedUrl: string; fileName: string }>> {
  const trimmedId = submissionId.trim();
  if (!trimmedId) {
    return { ok: false, error: "Pengumpulan tidak valid." };
  }

  const profile = await getCurrentUserProfile();

  const submission = await prisma.submission.findUnique({
    where: { id: trimmedId },
    select: {
      id: true,
      studentId: true,
      fileUrl: true,
      fileName: true,
      assignment: {
        select: {
          course: {
            select: {
              lecturerId: true,
            },
          },
        },
      },
    },
  });

  if (!submission) {
    return { ok: false, error: "Pengumpulan tidak ditemukan." };
  }

  const isOwner = submission.studentId === profile.id;
  const isCourseLecturer = submission.assignment.course.lecturerId === profile.id;

  if (!isOwner && !isCourseLecturer) {
    return { ok: false, error: "Anda tidak memiliki akses untuk melihat file ini." };
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase.storage
    .from(SUBMISSIONS_BUCKET)
    .createSignedUrl(submission.fileUrl, SIGNED_URL_TTL_SECONDS);

  if (error || !data?.signedUrl) {
    return { ok: false, error: "Gagal membuat tautan pratinjau file PDF." };
  }

  return {
    ok: true,
    data: {
      signedUrl: data.signedUrl,
      fileName: submission.fileName,
    },
  };
}

export async function gradeSubmission(
  input: GradeSubmissionInput,
): Promise<ActionResult<{ id: string; score: number; gradedAt: string }>> {
  const profile = await getCurrentUserProfile();

  if (profile.role !== UserRole.LECTURER) {
    return { ok: false, error: "Hanya dosen yang dapat menilai pengumpulan." };
  }

  const parsed = gradeSubmissionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data penilaian tidak valid.",
    };
  }

  const submission = await prisma.submission.findUnique({
    where: { id: parsed.data.submissionId },
    select: {
      id: true,
      assignment: {
        select: {
          id: true,
          courseId: true,
          maxScore: true,
          rubricJson: true,
          course: {
            select: {
              lecturerId: true,
            },
          },
        },
      },
    },
  });

  if (!submission) {
    return { ok: false, error: "Pengumpulan tidak ditemukan." };
  }

  if (submission.assignment.course.lecturerId !== profile.id) {
    return {
      ok: false,
      error: "Anda tidak memiliki akses untuk menilai pengumpulan ini.",
    };
  }

  const rubricCriteria = Array.isArray(submission.assignment.rubricJson)
    ? submission.assignment.rubricJson.filter((item): item is string => typeof item === "string")
    : [];

  if (rubricCriteria.length === 0 || parsed.data.criterionScores.length !== rubricCriteria.length) {
    return {
      ok: false,
      error: "Jumlah nilai kriteria harus sesuai dengan jumlah rubrik tugas.",
    };
  }

  const score = calculateEqualWeightScore(
    parsed.data.criterionScores,
    submission.assignment.maxScore,
  );
  const gradedAt = new Date();

  const updated = await prisma.submission.update({
    where: { id: submission.id },
    data: {
      rubricScoresJson: parsed.data.criterionScores,
      score,
      feedback: parsed.data.feedback,
      gradedAt,
    },
    select: {
      id: true,
      score: true,
      gradedAt: true,
    },
  });

  revalidatePath(
    `/courses/${submission.assignment.courseId}/assignments/${submission.assignment.id}`,
  );
  revalidatePath(`/courses/${submission.assignment.courseId}`);
  revalidatePath("/");

  return {
    ok: true,
    data: {
      id: updated.id,
      score: updated.score ?? score,
      gradedAt: (updated.gradedAt ?? gradedAt).toISOString(),
    },
  };
}
