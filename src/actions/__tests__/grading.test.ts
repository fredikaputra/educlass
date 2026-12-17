import { beforeEach, describe, expect, it, vi } from "vite-plus/test";

const { getCurrentUserProfile, revalidatePath, createAdminClient, prisma } = vi.hoisted(() => ({
  getCurrentUserProfile: vi.fn(),
  revalidatePath: vi.fn(),
  createAdminClient: vi.fn(),
  prisma: {
    submission: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
  },
}));

vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("@/src/lib/current-user", () => ({ getCurrentUserProfile }));
vi.mock("@/src/lib/supabase/admin", () => ({ createAdminClient }));
vi.mock("@/src/lib/prisma", () => ({ prisma }));

import { gradeSubmission } from "@/src/actions/submissions";

function mockSubmissionRecord(overrides?: {
  lecturerId?: string;
  maxScore?: number;
  rubricJson?: unknown;
}) {
  return {
    id: "sub-1",
    assignment: {
      id: "assignment-1",
      courseId: "course-1",
      maxScore: overrides?.maxScore ?? 100,
      rubricJson: overrides?.rubricJson ?? ["Clarity", "Technical accuracy", "Examples"],
      course: {
        lecturerId: overrides?.lecturerId ?? "lecturer-1",
      },
    },
  };
}

describe("gradeSubmission server action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects non-lecturer callers", async () => {
    getCurrentUserProfile.mockResolvedValue({ id: "student-1", role: "STUDENT" });

    const result = await gradeSubmission({
      submissionId: "sub-1",
      criterionScores: [80, 90, 95],
      feedback: "Good",
    });

    expect(result).toEqual({
      ok: false,
      error: "Hanya dosen yang dapat menilai pengumpulan.",
    });
    expect(prisma.submission.findUnique).not.toHaveBeenCalled();
  });

  it("rejects lecturers who do not own the course", async () => {
    getCurrentUserProfile.mockResolvedValue({ id: "lecturer-other", role: "LECTURER" });
    prisma.submission.findUnique.mockResolvedValue(
      mockSubmissionRecord({ lecturerId: "lecturer-owner" }),
    );

    const result = await gradeSubmission({
      submissionId: "sub-1",
      criterionScores: [80, 90, 95],
    });

    expect(result).toEqual({
      ok: false,
      error: "Anda tidak memiliki akses untuk menilai pengumpulan ini.",
    });
    expect(prisma.submission.update).not.toHaveBeenCalled();
  });

  it("rejects missing submissions", async () => {
    getCurrentUserProfile.mockResolvedValue({ id: "lecturer-1", role: "LECTURER" });
    prisma.submission.findUnique.mockResolvedValue(null);

    const result = await gradeSubmission({
      submissionId: "missing-sub",
      criterionScores: [80, 90, 95],
    });

    expect(result).toEqual({
      ok: false,
      error: "Pengumpulan tidak ditemukan.",
    });
    expect(prisma.submission.update).not.toHaveBeenCalled();
  });

  it("rejects invalid criterion scores", async () => {
    getCurrentUserProfile.mockResolvedValue({ id: "lecturer-1", role: "LECTURER" });

    for (const criterionScores of [[-1, 90, 95], [80, 101, 95], [Number.NaN, 90, 95], []]) {
      const result = await gradeSubmission({
        submissionId: "sub-1",
        criterionScores,
      });

      expect(result.ok).toBe(false);
    }

    expect(prisma.submission.findUnique).not.toHaveBeenCalled();
  });

  it("rejects criterion counts that do not match the assignment rubric", async () => {
    getCurrentUserProfile.mockResolvedValue({ id: "lecturer-1", role: "LECTURER" });
    prisma.submission.findUnique.mockResolvedValue(
      mockSubmissionRecord({ rubricJson: ["Clarity", "Technical accuracy", "Examples"] }),
    );

    const tooFew = await gradeSubmission({
      submissionId: "sub-1",
      criterionScores: [80, 90],
    });
    expect(tooFew).toEqual({
      ok: false,
      error: "Jumlah nilai kriteria harus sesuai dengan jumlah rubrik tugas.",
    });

    const tooMany = await gradeSubmission({
      submissionId: "sub-1",
      criterionScores: [80, 90, 95, 100],
    });
    expect(tooMany).toEqual({
      ok: false,
      error: "Jumlah nilai kriteria harus sesuai dengan jumlah rubrik tugas.",
    });

    expect(prisma.submission.update).not.toHaveBeenCalled();
  });

  it("computes the equal-weight score, persists grading data, and revalidates paths", async () => {
    getCurrentUserProfile.mockResolvedValue({ id: "lecturer-1", role: "LECTURER" });
    prisma.submission.findUnique.mockResolvedValue(mockSubmissionRecord({ maxScore: 100 }));
    const persistedGradedAt = new Date("2026-12-17T06:00:00.000Z");
    prisma.submission.update.mockResolvedValue({
      id: "sub-1",
      score: 88,
      gradedAt: persistedGradedAt,
    });

    const result = await gradeSubmission({
      submissionId: "sub-1",
      criterionScores: [80, 90, 95],
      feedback: "  Analisis sangat jelas.  ",
    });

    expect(result).toEqual({
      ok: true,
      data: {
        id: "sub-1",
        score: 88,
        gradedAt: persistedGradedAt.toISOString(),
      },
    });
    expect(prisma.submission.update).toHaveBeenCalledWith({
      where: { id: "sub-1" },
      data: {
        rubricScoresJson: [80, 90, 95],
        score: 88,
        feedback: "Analisis sangat jelas.",
        gradedAt: expect.any(Date),
      },
      select: {
        id: true,
        score: true,
        gradedAt: true,
      },
    });
    expect(revalidatePath).toHaveBeenCalledWith("/courses/course-1/assignments/assignment-1");
    expect(revalidatePath).toHaveBeenCalledWith("/courses/course-1");
    expect(revalidatePath).toHaveBeenCalledWith("/");
  });

  it("normalizes blank feedback to null and scales scores for non-100 maxScore", async () => {
    getCurrentUserProfile.mockResolvedValue({ id: "lecturer-1", role: "LECTURER" });
    prisma.submission.findUnique.mockResolvedValue(mockSubmissionRecord({ maxScore: 50 }));
    const persistedGradedAt = new Date("2026-12-17T06:05:00.000Z");
    prisma.submission.update.mockResolvedValue({
      id: "sub-1",
      score: 33,
      gradedAt: persistedGradedAt,
    });

    const result = await gradeSubmission({
      submissionId: "sub-1",
      criterionScores: [100, 100, 0],
      feedback: "   ",
    });

    expect(result).toEqual({
      ok: true,
      data: {
        id: "sub-1",
        score: 33,
        gradedAt: persistedGradedAt.toISOString(),
      },
    });
    expect(prisma.submission.update).toHaveBeenCalledWith({
      where: { id: "sub-1" },
      data: {
        rubricScoresJson: [100, 100, 0],
        score: 33,
        feedback: null,
        gradedAt: expect.any(Date),
      },
      select: {
        id: true,
        score: true,
        gradedAt: true,
      },
    });
  });
});
