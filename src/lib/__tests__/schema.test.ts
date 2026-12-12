import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vite-plus/test";

describe("EduClass Prisma schema", () => {
  const schema = readFileSync(resolve(process.cwd(), "prisma/schema.prisma"), "utf8");

  it("defines every EduClass model and role enum", () => {
    expect(schema).toMatch(/enum UserRole\s*\{/);
    expect(schema).toMatch(/LECTURER/);
    expect(schema).toMatch(/STUDENT/);

    for (const model of ["User", "Course", "Enrollment", "Assignment", "Submission"]) {
      expect(schema).toMatch(new RegExp(`model ${model}\\s*\\{`));
    }
  });

  it("defines MySQL, key lengths, and UUID defaults", () => {
    expect(schema).toMatch(/provider\s*=\s*"mysql"/);
    expect(schema).toMatch(/id\s+String\s+@id\s+@default\(uuid\(\)\)\s+@db\.VarChar\(36\)/);
    expect(schema).toMatch(/email\s+String\s+@unique\s+@db\.VarChar\(255\)/);
    expect(schema).toMatch(/fileUrl\s+String\s+@db\.VarChar\(500\)/);
  });

  it("defines submission timing and grading fields", () => {
    expect(schema).toMatch(/gradedAt\s+DateTime\?/);
    expect(schema).toMatch(/submittedAt\s+DateTime/);
    expect(schema).toMatch(/score\s+Int\?/);
    expect(schema).toMatch(/rubricScoresJson\s+Json\?/);
    expect(schema).toMatch(/feedback\s+String\?\s+@db\.Text/);
  });

  it("defines nullable join codes without duplicate status fields", () => {
    expect(schema).toMatch(/joinCode\s+String\?\s+@unique\s+@db\.VarChar\(6\)/);
    expect(schema).not.toMatch(/enum SubmissionStatus|status\s+SubmissionStatus/);
  });

  it("defines every required foreign-key relation", () => {
    expect(schema).toMatch(
      /lecturer\s+User\s+@relation\(fields:\s*\[lecturerId\],\s*references:\s*\[id\]\)/,
    );
    expect(schema).toMatch(
      /course\s+Course\s+@relation\(fields:\s*\[courseId\],\s*references:\s*\[id\]\)/,
    );
    expect(schema).toMatch(
      /student\s+User\s+@relation\(fields:\s*\[studentId\],\s*references:\s*\[id\]\)/,
    );
    expect(schema).toMatch(
      /assignment\s+Assignment\s+@relation\(fields:\s*\[assignmentId\],\s*references:\s*\[id\]\)/,
    );
  });

  it("prevents duplicate enrollments and submissions", () => {
    expect(schema).toMatch(/@@unique\(\[courseId,\s*studentId\]\)/);
    expect(schema).toMatch(/@@unique\(\[assignmentId,\s*studentId\]\)/);
  });

  it("uses Prisma-style model and field names", () => {
    expect(schema).toMatch(/model User\s*\{/);
    expect(schema).toMatch(/fullName\s+String/);
    expect(schema).toMatch(/lecturerId\s+String/);
    expect(schema).not.toMatch(/@@map|@map/);
  });
});
