import { beforeEach, describe, expect, it, vi } from "vite-plus/test";

const { getCurrentUserProfile, revalidatePath, prisma } = vi.hoisted(() => ({
  getCurrentUserProfile: vi.fn(),
  revalidatePath: vi.fn(),
  prisma: {
    course: {
      findUnique: vi.fn(),
    },
    assignment: {
      create: vi.fn(),
    },
  },
}));

vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("@/src/lib/current-user", () => ({ getCurrentUserProfile }));
vi.mock("@/src/lib/prisma", () => ({ prisma }));

import { createAssignment } from "@/src/actions/assignments";

function buildAssignmentFormData(overrides: Record<string, string | null> = {}) {
  const formData = new FormData();
  const futureIso = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  const defaults: Record<string, string> = {
    courseId: "course-1",
    title: "  Analisis Algoritma  ",
    instructions: "  Bandingkan kompleksitas waktu merge sort dan quick sort.  ",
    maxScore: "100",
    dueDate: futureIso,
    rubricJson: JSON.stringify(["  Kejelasan  ", "Ketepatan Analisis "]),
  };

  const merged: Record<string, string | null> = { ...defaults, ...overrides };

  for (const [key, value] of Object.entries(merged)) {
    if (value !== null) {
      formData.set(key, value);
    }
  }

  return formData;
}

describe("assignment server actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects non-lecturer callers", async () => {
    getCurrentUserProfile.mockResolvedValue({
      id: "student-1",
      role: "STUDENT",
    });

    const result = await createAssignment(buildAssignmentFormData());

    expect(result).toEqual({
      ok: false,
      error: "Hanya dosen yang dapat membuat tugas.",
    });
    expect(prisma.course.findUnique).not.toHaveBeenCalled();
    expect(prisma.assignment.create).not.toHaveBeenCalled();
  });

  it("rejects unauthorized lecturers or missing courses", async () => {
    getCurrentUserProfile.mockResolvedValue({
      id: "lecturer-1",
      role: "LECTURER",
    });
    prisma.course.findUnique.mockResolvedValue({
      id: "course-1",
      lecturerId: "lecturer-other",
    });

    const wrongOwnerResult = await createAssignment(buildAssignmentFormData());
    expect(wrongOwnerResult).toEqual({
      ok: false,
      error: "Mata kuliah tidak ditemukan atau Anda tidak memiliki akses.",
    });

    prisma.course.findUnique.mockResolvedValue(null);
    const missingCourseResult = await createAssignment(buildAssignmentFormData());
    expect(missingCourseResult).toEqual({
      ok: false,
      error: "Mata kuliah tidak ditemukan atau Anda tidak memiliki akses.",
    });
    expect(prisma.assignment.create).not.toHaveBeenCalled();
  });

  it("rejects invalid maxScore values", async () => {
    getCurrentUserProfile.mockResolvedValue({
      id: "lecturer-1",
      role: "LECTURER",
    });

    for (const invalidMaxScore of ["0", "-5", "12.5", "abc", ""]) {
      const result = await createAssignment(buildAssignmentFormData({ maxScore: invalidMaxScore }));
      expect(result.ok).toBe(false);
    }

    expect(prisma.assignment.create).not.toHaveBeenCalled();
  });

  it("rejects past or timezone-naive dueDate values", async () => {
    getCurrentUserProfile.mockResolvedValue({
      id: "lecturer-1",
      role: "LECTURER",
    });

    const pastResult = await createAssignment(
      buildAssignmentFormData({
        dueDate: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
      }),
    );
    expect(pastResult).toEqual({
      ok: false,
      error: "Tenggat waktu harus di masa depan.",
    });

    const naiveResult = await createAssignment(
      buildAssignmentFormData({
        dueDate: "2030-01-15T19:00",
      }),
    );
    expect(naiveResult).toEqual({
      ok: false,
      error: "Format tenggat waktu tidak valid.",
    });

    expect(prisma.assignment.create).not.toHaveBeenCalled();
  });

  it("rejects empty, whitespace-only, or malformed rubricJson", async () => {
    getCurrentUserProfile.mockResolvedValue({
      id: "lecturer-1",
      role: "LECTURER",
    });

    const emptyResult = await createAssignment(
      buildAssignmentFormData({ rubricJson: JSON.stringify([]) }),
    );
    expect(emptyResult).toEqual({
      ok: false,
      error: "Minimal 1 kriteria rubrik wajib diisi.",
    });

    const blankItemResult = await createAssignment(
      buildAssignmentFormData({ rubricJson: JSON.stringify(["Kejelasan", "   "]) }),
    );
    expect(blankItemResult).toEqual({
      ok: false,
      error: "Setiap kriteria rubrik tidak boleh kosong.",
    });

    const malformedResult = await createAssignment(
      buildAssignmentFormData({ rubricJson: "{not-json" }),
    );
    expect(malformedResult).toEqual({
      ok: false,
      error: "Format kriteria rubrik tidak valid.",
    });

    expect(prisma.assignment.create).not.toHaveBeenCalled();
  });

  it("persists trimmed assignment fields and revalidates course paths", async () => {
    getCurrentUserProfile.mockResolvedValue({
      id: "lecturer-1",
      role: "LECTURER",
    });
    prisma.course.findUnique.mockResolvedValue({
      id: "course-1",
      lecturerId: "lecturer-1",
    });
    prisma.assignment.create.mockResolvedValue({
      id: "assignment-1",
    });

    const futureIso = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const result = await createAssignment(buildAssignmentFormData({ dueDate: futureIso }));

    expect(result).toEqual({
      ok: true,
      data: { id: "assignment-1" },
    });
    expect(prisma.assignment.create).toHaveBeenCalledWith({
      data: {
        courseId: "course-1",
        title: "Analisis Algoritma",
        instructions: "Bandingkan kompleksitas waktu merge sort dan quick sort.",
        maxScore: 100,
        rubricJson: ["Kejelasan", "Ketepatan Analisis"],
        dueDate: new Date(futureIso),
      },
      select: { id: true },
    });
    expect(revalidatePath).toHaveBeenCalledWith("/courses/course-1");
    expect(revalidatePath).toHaveBeenCalledWith("/courses");
    expect(revalidatePath).toHaveBeenCalledWith("/");
  });

  it("accepts repeated rubric FormData fields when rubricJson is omitted", async () => {
    getCurrentUserProfile.mockResolvedValue({
      id: "lecturer-1",
      role: "LECTURER",
    });
    prisma.course.findUnique.mockResolvedValue({
      id: "course-1",
      lecturerId: "lecturer-1",
    });
    prisma.assignment.create.mockResolvedValue({
      id: "assignment-2",
    });

    const formData = buildAssignmentFormData({ rubricJson: null });
    formData.append("rubric", "  Struktur  ");
    formData.append("rubric", "  Kedalaman  ");

    const result = await createAssignment(formData);

    expect(result).toEqual({
      ok: true,
      data: { id: "assignment-2" },
    });
    expect(prisma.assignment.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          rubricJson: ["Struktur", "Kedalaman"],
        }),
      }),
    );
  });
});
