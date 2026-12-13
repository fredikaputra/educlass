"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { UserRole } from "@/src/generated/prisma/client";
import { getCurrentUserProfile } from "@/src/lib/current-user";
import { prisma } from "@/src/lib/prisma";

const JOIN_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const JOIN_CODE_LENGTH = 6;
const MAX_JOIN_CODE_ATTEMPTS = 5;

export type ActionResult<T = undefined> =
  | (T extends undefined ? { ok: true } : { ok: true; data: T })
  | { ok: false; error: string };

const createCourseSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Nama mata kuliah minimal 3 karakter.")
    .max(255, "Nama mata kuliah maksimal 255 karakter."),
  code: z
    .string()
    .trim()
    .min(2, "Kode mata kuliah minimal 2 karakter.")
    .max(50, "Kode mata kuliah maksimal 50 karakter.")
    .transform((value) => value.toUpperCase()),
  description: z
    .string()
    .trim()
    .max(2000, "Deskripsi maksimal 2000 karakter.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
});

const joinCourseSchema = z.object({
  joinCode: z
    .string()
    .trim()
    .transform((value) => value.toUpperCase())
    .refine((value) => /^[A-Z0-9]{6}$/.test(value), {
      message: "Kode gabung harus terdiri dari 6 karakter huruf atau angka.",
    }),
});

function generateJoinCode(): string {
  const bytes = randomBytes(JOIN_CODE_LENGTH);
  let code = "";
  for (let i = 0; i < JOIN_CODE_LENGTH; i += 1) {
    code += JOIN_CODE_ALPHABET[bytes[i] % JOIN_CODE_ALPHABET.length];
  }
  return code;
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

export async function createCourse(
  formData: FormData,
): Promise<ActionResult<{ id: string; joinCode: string | null }>> {
  const profile = await getCurrentUserProfile();

  if (profile.role !== UserRole.LECTURER) {
    return { ok: false, error: "Hanya dosen yang dapat membuat mata kuliah." };
  }

  const parsed = createCourseSchema.safeParse({
    title: String(formData.get("title") ?? ""),
    code: String(formData.get("code") ?? ""),
    description: formData.get("description") ? String(formData.get("description")) : undefined,
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Data mata kuliah tidak valid." };
  }

  for (let attempt = 0; attempt < MAX_JOIN_CODE_ATTEMPTS; attempt += 1) {
    const joinCode = generateJoinCode();

    try {
      const course = await prisma.course.create({
        data: {
          title: parsed.data.title,
          code: parsed.data.code,
          description: parsed.data.description,
          joinCode,
          lecturerId: profile.id,
        },
        select: {
          id: true,
          joinCode: true,
        },
      });

      revalidatePath("/courses");
      revalidatePath("/");

      return { ok: true, data: course };
    } catch (error) {
      if (isUniqueConstraintError(error) && attempt < MAX_JOIN_CODE_ATTEMPTS - 1) {
        continue;
      }

      if (isUniqueConstraintError(error)) {
        return {
          ok: false,
          error: "Gagal membuat kode gabung unik. Silakan coba lagi.",
        };
      }

      throw error;
    }
  }

  return { ok: false, error: "Gagal membuat kode gabung unik. Silakan coba lagi." };
}

export async function joinCourse(formData: FormData): Promise<ActionResult<{ courseId: string }>> {
  const profile = await getCurrentUserProfile();

  if (profile.role !== UserRole.STUDENT) {
    return { ok: false, error: "Hanya mahasiswa yang dapat bergabung ke mata kuliah." };
  }

  const parsed = joinCourseSchema.safeParse({
    joinCode: String(formData.get("joinCode") ?? ""),
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Kode gabung tidak valid." };
  }

  const course = await prisma.course.findUnique({
    where: { joinCode: parsed.data.joinCode },
    select: { id: true },
  });

  if (!course) {
    return {
      ok: false,
      error: "Kode gabung tidak ditemukan atau pendaftaran sedang dinonaktifkan.",
    };
  }

  const existingEnrollment = await prisma.enrollment.findUnique({
    where: {
      courseId_studentId: {
        courseId: course.id,
        studentId: profile.id,
      },
    },
    select: { id: true },
  });

  if (existingEnrollment) {
    return { ok: false, error: "Anda sudah terdaftar di mata kuliah ini." };
  }

  try {
    await prisma.enrollment.create({
      data: {
        courseId: course.id,
        studentId: profile.id,
      },
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return { ok: false, error: "Anda sudah terdaftar di mata kuliah ini." };
    }

    throw error;
  }

  revalidatePath("/courses");
  revalidatePath("/");

  return { ok: true, data: { courseId: course.id } };
}

export async function disableCourseJoinCode(courseId: string): Promise<ActionResult> {
  const profile = await getCurrentUserProfile();

  if (profile.role !== UserRole.LECTURER) {
    return { ok: false, error: "Hanya dosen yang dapat mengubah kode gabung." };
  }

  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: { id: true, lecturerId: true },
  });

  if (!course || course.lecturerId !== profile.id) {
    return { ok: false, error: "Mata kuliah tidak ditemukan atau Anda tidak memiliki akses." };
  }

  await prisma.course.update({
    where: { id: course.id },
    data: { joinCode: null },
  });

  revalidatePath("/courses");

  return { ok: true };
}

export async function regenerateCourseJoinCode(
  courseId: string,
): Promise<ActionResult<{ joinCode: string }>> {
  const profile = await getCurrentUserProfile();

  if (profile.role !== UserRole.LECTURER) {
    return { ok: false, error: "Hanya dosen yang dapat mengubah kode gabung." };
  }

  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: { id: true, lecturerId: true },
  });

  if (!course || course.lecturerId !== profile.id) {
    return { ok: false, error: "Mata kuliah tidak ditemukan atau Anda tidak memiliki akses." };
  }

  for (let attempt = 0; attempt < MAX_JOIN_CODE_ATTEMPTS; attempt += 1) {
    const joinCode = generateJoinCode();

    try {
      await prisma.course.update({
        where: { id: course.id },
        data: { joinCode },
      });

      revalidatePath("/courses");

      return { ok: true, data: { joinCode } };
    } catch (error) {
      if (isUniqueConstraintError(error) && attempt < MAX_JOIN_CODE_ATTEMPTS - 1) {
        continue;
      }

      if (isUniqueConstraintError(error)) {
        return { ok: false, error: "Gagal membuat kode gabung baru. Silakan coba lagi." };
      }

      throw error;
    }
  }

  return { ok: false, error: "Gagal membuat kode gabung baru. Silakan coba lagi." };
}
