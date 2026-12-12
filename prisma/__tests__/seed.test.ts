import { describe, expect, it } from "vite-plus/test";

import { seedAssignments, seedCourses, seedEnrollments, seedSubmissions, seedUsers } from "../seed";

describe("database seed payloads", () => {
  it("uses 6-character uppercase join codes", () => {
    for (const course of seedCourses) {
      expect(course.joinCode).toMatch(/^[A-Z0-9]{6}$/);
      expect(course.joinCode).toHaveLength(6);
    }
  });

  it("defines valid rubrics and positive score limits", () => {
    for (const assignment of seedAssignments) {
      expect(assignment.maxScore).toBeGreaterThan(0);
      expect(Array.isArray(assignment.rubricJson)).toBe(true);
      expect(assignment.rubricJson.length).toBeGreaterThan(0);
      expect(assignment.rubricJson.every((criterion) => criterion.trim().length > 0)).toBe(true);
    }
  });

  it("includes lecturer, student, course, and enrollment payloads", () => {
    expect(seedUsers.some((user) => user.role === "LECTURER")).toBe(true);
    expect(seedUsers.some((user) => user.role === "STUDENT")).toBe(true);
    expect(seedCourses).not.toHaveLength(0);
    expect(seedEnrollments).toHaveLength(seedUsers.length - 1);
    expect(seedUsers.every((user) => user.email.endsWith("@example.com"))).toBe(true);
    expect(
      seedCourses.every((course) => seedUsers.some((user) => user.email === course.lecturerEmail)),
    ).toBe(true);
    expect(
      seedEnrollments.every(
        (enrollment) =>
          seedUsers.some((user) => user.email === enrollment.studentEmail) &&
          seedCourses.some((course) => course.joinCode === enrollment.courseJoinCode),
      ),
    ).toBe(true);
    expect(
      seedSubmissions.every(
        (submission) =>
          seedUsers.some((user) => user.email === submission.studentEmail) &&
          seedAssignments.some((assignment) => assignment.title === submission.assignmentTitle),
      ),
    ).toBe(true);
  });

  it("creates graded, on-time, and late submission timestamps", () => {
    for (const submission of seedSubmissions) {
      expect(submission.submittedAt).toBeInstanceOf(Date);
    }

    const dueDate = seedAssignments[0].dueDate;
    const graded = seedSubmissions.find((submission) => submission.gradedAt);
    const onTime = seedSubmissions.find(
      (submission) => !submission.gradedAt && submission.submittedAt <= dueDate,
    );
    const late = seedSubmissions.find(
      (submission) => !submission.gradedAt && submission.submittedAt > dueDate,
    );

    expect(graded?.gradedAt).toBeInstanceOf(Date);
    expect(onTime?.gradedAt).toBeUndefined();
    expect(late?.gradedAt).toBeUndefined();
    expect(late?.submittedAt.getTime()).toBeGreaterThan(dueDate.getTime());
  });

  it("keeps submission timestamps realistic relative to assignment deadlines", () => {
    for (const submission of seedSubmissions) {
      const assignment = seedAssignments.find(
        (candidate) => candidate.title === submission.assignmentTitle,
      );

      expect(assignment).toBeDefined();
      expect(submission.submittedAt.getTime()).toBeLessThanOrEqual(
        assignment!.dueDate.getTime() + 7 * 24 * 60 * 60 * 1000,
      );
    }
  });

  it("uses a future deadline for the demo assignment", () => {
    expect(seedAssignments[0].dueDate.getTime()).toBeGreaterThan(Date.now());
  });
});
