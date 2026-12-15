"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { UserRole } from "@/src/generated/prisma/client";
import { getCurrentUserProfile } from "@/src/lib/current-user";
import { prisma } from "@/src/lib/prisma";
import type { ActionResult } from "./courses";

const createAssignmentSchema = z.object({
  courseId: z.string().trim().min(1, "Mata kuliah tidak valid."),
  title: z
    .string()
    .trim()
    .min(3, "Judul tugas minimal 3 karakter.")
    .max(255, "Judul tugas maksimal 255 karakter."),
  instructions: z
    .string()
    .trim()
    .min(5, "Instruksi tugas minimal 5 karakter.")
    .max(10000, "Instruksi tugas maksimal 10000 karakter."),
  maxScore: z.preprocess(
    (value) => {
      if (typeof value === "number") return value;
      if (typeof value === "string") {
        const trimmed = value.trim();
        if (trimmed === "") return Number.NaN;
        return Number(trimmed);
      }
      return Number.NaN;
    },
    z
      .number("Nilai maksimal harus berupa bilangan bulat minimal 1.")
      .int("Nilai maksimal harus berupa bilangan bulat minimal 1.")
      .min(1, "Nilai maksimal minimal 1.")
      .max(1000, "Nilai maksimal maksimal 1000."),
  ),
  dueDate: z
    .string()
    .trim()
    .pipe(z.iso.datetime({ offset: true, message: "Format tenggat waktu tidak valid." }))
    .transform((value) => new Date(value))
    .refine((date) => !Number.isNaN(date.getTime()) && date.getTime() > Date.now(), {
      message: "Tenggat waktu harus di masa depan.",
    }),
  rubricJson: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Setiap kriteria rubrik tidak boleh kosong.")
        .max(200, "Kriteria rubrik maksimal 200 karakter."),
    )
    .min(1, "Minimal 1 kriteria rubrik wajib diisi.")
    .max(20, "Maksimal 20 kriteria rubrik."),
});

function getFormText(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function parseRubricInput(
  formData: FormData,
): { ok: true; value: unknown } | { ok: false; error: string } {
  if (!formData.has("rubricJson")) {
    return {
      ok: true,
      value: formData.getAll("rubric").filter((item): item is string => typeof item === "string"),
    };
  }

  try {
    const parsed = JSON.parse(getFormText(formData, "rubricJson"));
    if (!Array.isArray(parsed)) {
      return { ok: false, error: "Format kriteria rubrik tidak valid." };
    }
    return { ok: true, value: parsed };
  } catch {
    return { ok: false, error: "Format kriteria rubrik tidak valid." };
  }
}

export async function createAssignment(formData: FormData): Promise<ActionResult<{ id: string }>> {
  const profile = await getCurrentUserProfile();

  if (profile.role !== UserRole.LECTURER) {
    return { ok: false, error: "Hanya dosen yang dapat membuat tugas." };
  }

  const rubricInput = parseRubricInput(formData);
  if (!rubricInput.ok) {
    return rubricInput;
  }

  const parsed = createAssignmentSchema.safeParse({
    courseId: getFormText(formData, "courseId"),
    title: getFormText(formData, "title"),
    instructions: getFormText(formData, "instructions"),
    maxScore: formData.get("maxScore"),
    dueDate: getFormText(formData, "dueDate"),
    rubricJson: rubricInput.value,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data tugas tidak valid.",
    };
  }

  const course = await prisma.course.findUnique({
    where: { id: parsed.data.courseId },
    select: { id: true, lecturerId: true },
  });

  if (!course || course.lecturerId !== profile.id) {
    return {
      ok: false,
      error: "Mata kuliah tidak ditemukan atau Anda tidak memiliki akses.",
    };
  }

  const assignment = await prisma.assignment.create({
    data: {
      courseId: course.id,
      title: parsed.data.title,
      instructions: parsed.data.instructions,
      maxScore: parsed.data.maxScore,
      rubricJson: parsed.data.rubricJson,
      dueDate: parsed.data.dueDate,
    },
    select: { id: true },
  });

  revalidatePath(`/courses/${course.id}`);
  revalidatePath("/courses");
  revalidatePath("/");

  return { ok: true, data: { id: assignment.id } };
}
