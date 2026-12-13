import { beforeEach, describe, expect, it, vi } from "vite-plus/test";

const { getCurrentUserProfile, revalidatePath, prisma } = vi.hoisted(() => ({
  getCurrentUserProfile: vi.fn(),
  revalidatePath: vi.fn(),
  prisma: {
    course: {
      create: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    enrollment: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
  },
}));

vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("@/src/lib/current-user", () => ({ getCurrentUserProfile }));
vi.mock("@/src/lib/prisma", () => ({ prisma }));

import {
  createCourse,
  disableCourseJoinCode,
  joinCourse,
  regenerateCourseJoinCode,
} from "@/src/actions/courses";

describe("course server actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("createCourse", () => {
    it("rejects non-lecturer users", async () => {
      getCurrentUserProfile.mockResolvedValue({
        id: "student-1",
        role: "STUDENT",
      });

      const formData = new FormData();
      formData.set("title", "Basis Data");
      formData.set("code", "CS201");

      const result = await createCourse(formData);

      expect(result).toEqual({
        ok: false,
        error: "Hanya dosen yang dapat membuat mata kuliah.",
      });
      expect(prisma.course.create).not.toHaveBeenCalled();
    });

    it("generates a 6-character uppercase joinCode and revalidates /courses", async () => {
      getCurrentUserProfile.mockResolvedValue({
        id: "lecturer-1",
        role: "LECTURER",
      });

      prisma.course.create.mockImplementation(async ({ data }: { data: { joinCode: string } }) => ({
        id: "course-1",
        joinCode: data.joinCode,
      }));

      const formData = new FormData();
      formData.set("title", "Algoritma dan Struktur Data");
      formData.set("code", "cs101");
      formData.set("description", "Materi dasar struktur data");

      const result = await createCourse(formData);

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.joinCode).toMatch(/^[A-Z0-9]{6}$/);
      }
      expect(prisma.course.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            title: "Algoritma dan Struktur Data",
            code: "CS101",
            lecturerId: "lecturer-1",
          }),
        }),
      );
      expect(revalidatePath).toHaveBeenCalledWith("/courses");
      expect(revalidatePath).toHaveBeenCalledWith("/");
    });

    it("retries on joinCode unique constraint collision (P2002)", async () => {
      getCurrentUserProfile.mockResolvedValue({
        id: "lecturer-1",
        role: "LECTURER",
      });

      prisma.course.create
        .mockRejectedValueOnce({ code: "P2002" })
        .mockResolvedValueOnce({ id: "course-2", joinCode: "ABCDEF" });

      const formData = new FormData();
      formData.set("title", "Sistem Operasi");
      formData.set("code", "CS301");

      const result = await createCourse(formData);

      expect(result).toEqual({
        ok: true,
        data: { id: "course-2", joinCode: "ABCDEF" },
      });
      expect(prisma.course.create).toHaveBeenCalledTimes(2);
    });
  });

  describe("joinCourse", () => {
    it("normalizes lowercase/whitespace joinCode and creates enrollment", async () => {
      getCurrentUserProfile.mockResolvedValue({
        id: "student-1",
        role: "STUDENT",
      });

      prisma.course.findUnique.mockResolvedValue({ id: "course-1" });
      prisma.enrollment.findUnique.mockResolvedValue(null);
      prisma.enrollment.create.mockResolvedValue({ id: "enroll-1" });

      const formData = new FormData();
      formData.set("joinCode", "  cs101a  ");

      const result = await joinCourse(formData);

      expect(result).toEqual({ ok: true, data: { courseId: "course-1" } });
      expect(prisma.course.findUnique).toHaveBeenCalledWith({
        where: { joinCode: "CS101A" },
        select: { id: true },
      });
      expect(prisma.enrollment.create).toHaveBeenCalledWith({
        data: { courseId: "course-1", studentId: "student-1" },
      });
      expect(revalidatePath).toHaveBeenCalledWith("/courses");
    });

    it("returns a friendly error for duplicate enrollments without crashing", async () => {
      getCurrentUserProfile.mockResolvedValue({
        id: "student-1",
        role: "STUDENT",
      });

      prisma.course.findUnique.mockResolvedValue({ id: "course-1" });
      prisma.enrollment.findUnique.mockResolvedValue({ id: "enroll-1" });

      const formData = new FormData();
      formData.set("joinCode", "CS101A");

      const result = await joinCourse(formData);

      expect(result).toEqual({
        ok: false,
        error: "Anda sudah terdaftar di mata kuliah ini.",
      });
      expect(prisma.enrollment.create).not.toHaveBeenCalled();
    });

    it("returns an error for invalid or disabled joinCode", async () => {
      getCurrentUserProfile.mockResolvedValue({
        id: "student-1",
        role: "STUDENT",
      });

      prisma.course.findUnique.mockResolvedValue(null);

      const formData = new FormData();
      formData.set("joinCode", "ZZZZZZ");

      const result = await joinCourse(formData);

      expect(result).toEqual({
        ok: false,
        error: "Kode gabung tidak ditemukan atau pendaftaran sedang dinonaktifkan.",
      });
    });

    it("rejects non-student users", async () => {
      getCurrentUserProfile.mockResolvedValue({
        id: "lecturer-1",
        role: "LECTURER",
      });

      const formData = new FormData();
      formData.set("joinCode", "CS101A");

      const result = await joinCourse(formData);

      expect(result).toEqual({
        ok: false,
        error: "Hanya mahasiswa yang dapat bergabung ke mata kuliah.",
      });
    });
  });

  describe("joinCode management", () => {
    it("allows course owner lecturer to disable and regenerate joinCode", async () => {
      getCurrentUserProfile.mockResolvedValue({
        id: "lecturer-1",
        role: "LECTURER",
      });
      prisma.course.findUnique.mockResolvedValue({
        id: "course-1",
        lecturerId: "lecturer-1",
      });
      prisma.course.update.mockResolvedValue({ id: "course-1" });

      const disableResult = await disableCourseJoinCode("course-1");
      expect(disableResult).toEqual({ ok: true });
      expect(prisma.course.update).toHaveBeenCalledWith({
        where: { id: "course-1" },
        data: { joinCode: null },
      });

      const regenResult = await regenerateCourseJoinCode("course-1");
      expect(regenResult.ok).toBe(true);
      if (regenResult.ok) {
        expect(regenResult.data.joinCode).toMatch(/^[A-Z0-9]{6}$/);
      }
    });
  });
});
