import { beforeEach, describe, expect, it, vi } from "vite-plus/test";

const {
  getCurrentUserProfile,
  revalidatePath,
  createAdminClient,
  storageUpload,
  storageRemove,
  storageCreateSignedUrl,
  storageFrom,
  prisma,
} = vi.hoisted(() => {
  const storageUpload = vi.fn();
  const storageRemove = vi.fn();
  const storageCreateSignedUrl = vi.fn();
  const storageFrom = vi.fn(() => ({
    upload: storageUpload,
    remove: storageRemove,
    createSignedUrl: storageCreateSignedUrl,
  }));

  return {
    getCurrentUserProfile: vi.fn(),
    revalidatePath: vi.fn(),
    storageUpload,
    storageRemove,
    storageCreateSignedUrl,
    storageFrom,
    createAdminClient: vi.fn(() => ({
      storage: {
        from: storageFrom,
      },
    })),
    prisma: {
      assignment: {
        findUnique: vi.fn(),
      },
      enrollment: {
        findUnique: vi.fn(),
      },
      submission: {
        findUnique: vi.fn(),
        upsert: vi.fn(),
      },
    },
  };
});

vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("@/src/lib/current-user", () => ({ getCurrentUserProfile }));
vi.mock("@/src/lib/supabase/admin", () => ({ createAdminClient }));
vi.mock("@/src/lib/prisma", () => ({ prisma }));

import { getSubmissionFileUrl, submitAssignment } from "@/src/actions/submissions";

function createPdfFile(name = "jawaban.pdf", type = "application/pdf", content?: Uint8Array) {
  const bytes = content ?? new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);
  const buffer = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
  return new File([buffer], name, { type });
}

function buildSubmissionFormData(
  overrides: {
    assignmentId?: string;
    notes?: string;
    file?: File | null;
  } = {},
) {
  const formData = new FormData();
  formData.set("assignmentId", overrides.assignmentId ?? "assignment-1");

  if (overrides.notes !== undefined) {
    formData.set("notes", overrides.notes);
  }

  if (overrides.file !== null) {
    formData.set("file", overrides.file ?? createPdfFile());
  }

  return formData;
}

describe("submission server actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    storageUpload.mockResolvedValue({ data: { path: "stored.pdf" }, error: null });
    storageRemove.mockResolvedValue({ data: [], error: null });
    storageCreateSignedUrl.mockResolvedValue({
      data: { signedUrl: "https://storage.supabase.co/signed/submission.pdf?token=abc" },
      error: null,
    });
  });

  describe("submitAssignment", () => {
    it("rejects non-student callers", async () => {
      getCurrentUserProfile.mockResolvedValue({ id: "lecturer-1", role: "LECTURER" });

      const result = await submitAssignment(buildSubmissionFormData());

      expect(result).toEqual({
        ok: false,
        error: "Hanya mahasiswa yang dapat mengumpulkan tugas.",
      });
      expect(storageUpload).not.toHaveBeenCalled();
    });

    it("rejects missing files and non-PDF MIME types", async () => {
      getCurrentUserProfile.mockResolvedValue({ id: "student-1", role: "STUDENT" });

      const missingResult = await submitAssignment(buildSubmissionFormData({ file: null }));
      expect(missingResult).toEqual({
        ok: false,
        error: "File PDF wajib dipilih.",
      });

      const txtFile = createPdfFile("notes.txt", "text/plain", new TextEncoder().encode("hello"));
      const nonPdfResult = await submitAssignment(buildSubmissionFormData({ file: txtFile }));
      expect(nonPdfResult).toEqual({
        ok: false,
        error: "Hanya file PDF yang diperbolehkan.",
      });
    });

    it("rejects files without %PDF- magic bytes", async () => {
      getCurrentUserProfile.mockResolvedValue({ id: "student-1", role: "STUDENT" });

      const fakePdf = createPdfFile(
        "fake.pdf",
        "application/pdf",
        new TextEncoder().encode("NOT_A_PDF_FILE"),
      );
      const result = await submitAssignment(buildSubmissionFormData({ file: fakePdf }));

      expect(result).toEqual({
        ok: false,
        error: "File tidak valid. Pastikan file adalah dokumen PDF yang benar.",
      });
      expect(prisma.assignment.findUnique).not.toHaveBeenCalled();
    });

    it("rejects PDFs exceeding 10 MB", async () => {
      getCurrentUserProfile.mockResolvedValue({ id: "student-1", role: "STUDENT" });

      const oversized = new Uint8Array(10 * 1024 * 1024 + 1);
      oversized.set([0x25, 0x50, 0x44, 0x46, 0x2d]);
      const oversizedFile = createPdfFile("huge.pdf", "application/pdf", oversized);

      const result = await submitAssignment(buildSubmissionFormData({ file: oversizedFile }));

      expect(result).toEqual({
        ok: false,
        error: "Ukuran file maksimal 10 MB.",
      });
      expect(storageUpload).not.toHaveBeenCalled();
    });

    it("rejects unenrolled students", async () => {
      getCurrentUserProfile.mockResolvedValue({ id: "student-1", role: "STUDENT" });
      prisma.assignment.findUnique.mockResolvedValue({
        id: "assignment-1",
        courseId: "course-1",
      });
      prisma.enrollment.findUnique.mockResolvedValue(null);

      const result = await submitAssignment(buildSubmissionFormData());

      expect(result).toEqual({
        ok: false,
        error: "Anda tidak terdaftar pada mata kuliah ini.",
      });
      expect(storageUpload).not.toHaveBeenCalled();
    });

    it("blocks re-upload once the submission has been graded", async () => {
      getCurrentUserProfile.mockResolvedValue({ id: "student-1", role: "STUDENT" });
      prisma.assignment.findUnique.mockResolvedValue({
        id: "assignment-1",
        courseId: "course-1",
      });
      prisma.enrollment.findUnique.mockResolvedValue({ id: "enroll-1" });
      prisma.submission.findUnique.mockResolvedValue({
        id: "sub-1",
        fileUrl: "student-1/assignment-1/old.pdf",
        gradedAt: new Date("2026-12-10T10:00:00.000Z"),
      });

      const result = await submitAssignment(buildSubmissionFormData());

      expect(result).toEqual({
        ok: false,
        error: "Tugas yang sudah dinilai tidak dapat diunggah ulang.",
      });
      expect(storageUpload).not.toHaveBeenCalled();
      expect(prisma.submission.upsert).not.toHaveBeenCalled();
    });

    it("uploads a valid PDF, upserts the submission, and revalidates paths", async () => {
      getCurrentUserProfile.mockResolvedValue({ id: "student-1", role: "STUDENT" });
      prisma.assignment.findUnique.mockResolvedValue({
        id: "assignment-1",
        courseId: "course-1",
      });
      prisma.enrollment.findUnique.mockResolvedValue({ id: "enroll-1" });
      prisma.submission.findUnique.mockResolvedValue(null);
      prisma.submission.upsert.mockResolvedValue({
        id: "sub-1",
        fileName: "jawaban_saya.pdf",
      });

      const result = await submitAssignment(
        buildSubmissionFormData({
          file: createPdfFile("jawaban saya.pdf"),
          notes: "  Berikut jawaban saya.  ",
        }),
      );

      expect(result).toEqual({
        ok: true,
        data: { id: "sub-1", fileName: "jawaban_saya.pdf" },
      });
      expect(storageFrom).toHaveBeenCalledWith("submissions");
      expect(storageUpload).toHaveBeenCalledWith(
        expect.stringMatching(/^student-1\/assignment-1\/[0-9a-f-]+-jawaban_saya\.pdf$/),
        expect.any(Uint8Array),
        { contentType: "application/pdf", upsert: false },
      );
      expect(prisma.submission.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          create: expect.objectContaining({
            assignmentId: "assignment-1",
            studentId: "student-1",
            fileName: "jawaban_saya.pdf",
            notes: "Berikut jawaban saya.",
          }),
        }),
      );
      expect(storageRemove).not.toHaveBeenCalled();
      expect(revalidatePath).toHaveBeenCalledWith("/courses/course-1/assignments/assignment-1");
      expect(revalidatePath).toHaveBeenCalledWith("/courses/course-1");
      expect(revalidatePath).toHaveBeenCalledWith("/");
    });

    it("deletes the previous storage object on ungraded re-upload", async () => {
      getCurrentUserProfile.mockResolvedValue({ id: "student-1", role: "STUDENT" });
      prisma.assignment.findUnique.mockResolvedValue({
        id: "assignment-1",
        courseId: "course-1",
      });
      prisma.enrollment.findUnique.mockResolvedValue({ id: "enroll-1" });
      prisma.submission.findUnique.mockResolvedValue({
        id: "sub-1",
        fileUrl: "student-1/assignment-1/previous.pdf",
        gradedAt: null,
      });
      prisma.submission.upsert.mockResolvedValue({
        id: "sub-1",
        fileName: "revisi.pdf",
      });

      const result = await submitAssignment(
        buildSubmissionFormData({ file: createPdfFile("revisi.pdf") }),
      );

      expect(result.ok).toBe(true);
      expect(storageRemove).toHaveBeenCalledWith(["student-1/assignment-1/previous.pdf"]);
    });

    it("cleans up the newly uploaded storage object if DB upsert fails", async () => {
      getCurrentUserProfile.mockResolvedValue({ id: "student-1", role: "STUDENT" });
      prisma.assignment.findUnique.mockResolvedValue({
        id: "assignment-1",
        courseId: "course-1",
      });
      prisma.enrollment.findUnique.mockResolvedValue({ id: "enroll-1" });
      prisma.submission.findUnique.mockResolvedValue(null);
      prisma.submission.upsert.mockRejectedValue(new Error("DB write failed"));

      await expect(submitAssignment(buildSubmissionFormData())).rejects.toThrow("DB write failed");

      expect(storageRemove).toHaveBeenCalledWith([
        expect.stringMatching(/^student-1\/assignment-1\/[0-9a-f-]+-jawaban\.pdf$/),
      ]);
    });
  });

  describe("getSubmissionFileUrl", () => {
    it("rejects callers who are neither the owner nor the course lecturer", async () => {
      getCurrentUserProfile.mockResolvedValue({ id: "other-student", role: "STUDENT" });
      prisma.submission.findUnique.mockResolvedValue({
        id: "sub-1",
        studentId: "student-1",
        fileUrl: "student-1/assignment-1/file.pdf",
        fileName: "file.pdf",
        assignment: {
          course: {
            lecturerId: "lecturer-1",
          },
        },
      });

      const result = await getSubmissionFileUrl("sub-1");

      expect(result).toEqual({
        ok: false,
        error: "Anda tidak memiliki akses untuk melihat file ini.",
      });
      expect(storageCreateSignedUrl).not.toHaveBeenCalled();
    });

    it("allows the submission owner to generate a signed URL", async () => {
      getCurrentUserProfile.mockResolvedValue({ id: "student-1", role: "STUDENT" });
      prisma.submission.findUnique.mockResolvedValue({
        id: "sub-1",
        studentId: "student-1",
        fileUrl: "student-1/assignment-1/file.pdf",
        fileName: "file.pdf",
        assignment: {
          course: {
            lecturerId: "lecturer-1",
          },
        },
      });

      const result = await getSubmissionFileUrl("sub-1");

      expect(result).toEqual({
        ok: true,
        data: {
          signedUrl: "https://storage.supabase.co/signed/submission.pdf?token=abc",
          fileName: "file.pdf",
        },
      });
      expect(storageCreateSignedUrl).toHaveBeenCalledWith("student-1/assignment-1/file.pdf", 300);
    });

    it("allows the course lecturer to generate a signed URL", async () => {
      getCurrentUserProfile.mockResolvedValue({ id: "lecturer-1", role: "LECTURER" });
      prisma.submission.findUnique.mockResolvedValue({
        id: "sub-1",
        studentId: "student-1",
        fileUrl: "student-1/assignment-1/file.pdf",
        fileName: "file.pdf",
        assignment: {
          course: {
            lecturerId: "lecturer-1",
          },
        },
      });

      const result = await getSubmissionFileUrl("sub-1");

      expect(result.ok).toBe(true);
      expect(storageCreateSignedUrl).toHaveBeenCalledWith("student-1/assignment-1/file.pdf", 300);
    });

    it("handles missing submissions and Supabase signed URL errors", async () => {
      getCurrentUserProfile.mockResolvedValue({ id: "lecturer-1", role: "LECTURER" });
      prisma.submission.findUnique.mockResolvedValue(null);

      const missingResult = await getSubmissionFileUrl("missing");
      expect(missingResult).toEqual({
        ok: false,
        error: "Pengumpulan tidak ditemukan.",
      });

      prisma.submission.findUnique.mockResolvedValue({
        id: "sub-1",
        studentId: "student-1",
        fileUrl: "student-1/assignment-1/file.pdf",
        fileName: "file.pdf",
        assignment: {
          course: {
            lecturerId: "lecturer-1",
          },
        },
      });
      storageCreateSignedUrl.mockResolvedValue({
        data: null,
        error: { message: "Object not found" },
      });

      const errorResult = await getSubmissionFileUrl("sub-1");
      expect(errorResult).toEqual({
        ok: false,
        error: "Gagal membuat tautan pratinjau file PDF.",
      });
    });
  });
});
