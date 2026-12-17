import { describe, expect, it } from "vite-plus/test";

import { getSubmissionStatus } from "@/src/lib/submission-status";

describe("getSubmissionStatus", () => {
  const dueDate = new Date("2026-12-20T16:59:59.000Z");

  it("prioritizes GRADED over LATE when gradedAt is present", () => {
    expect(
      getSubmissionStatus({
        submittedAt: new Date("2026-12-21T10:00:00.000Z"),
        dueDate,
        gradedAt: new Date("2026-12-22T09:00:00.000Z"),
      }),
    ).toBe("GRADED");
  });

  it("returns GRADED when submitted on time and graded", () => {
    expect(
      getSubmissionStatus({
        submittedAt: new Date("2026-12-19T10:00:00.000Z"),
        dueDate,
        gradedAt: new Date("2026-12-20T09:00:00.000Z"),
      }),
    ).toBe("GRADED");
  });

  it("returns LATE when submitted after dueDate and ungraded", () => {
    expect(
      getSubmissionStatus({
        submittedAt: new Date("2026-12-20T17:00:00.000Z"),
        dueDate,
        gradedAt: null,
      }),
    ).toBe("LATE");
  });

  it("returns SUBMITTED when submitted before or exactly on dueDate", () => {
    expect(
      getSubmissionStatus({
        submittedAt: new Date("2026-12-19T12:00:00.000Z"),
        dueDate,
      }),
    ).toBe("SUBMITTED");

    expect(
      getSubmissionStatus({
        submittedAt: new Date(dueDate.getTime()),
        dueDate,
        gradedAt: null,
      }),
    ).toBe("SUBMITTED");
  });

  it("accepts ISO timestamp strings", () => {
    expect(
      getSubmissionStatus({
        submittedAt: "2026-12-20T18:00:00+07:00",
        dueDate: "2026-12-20T23:59:59+07:00",
        gradedAt: null,
      }),
    ).toBe("SUBMITTED");

    expect(
      getSubmissionStatus({
        submittedAt: "2026-12-21T00:00:00+07:00",
        dueDate: "2026-12-20T23:59:59+07:00",
        gradedAt: null,
      }),
    ).toBe("LATE");
  });
});
