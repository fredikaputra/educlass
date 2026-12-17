export type SubmissionStatus = "GRADED" | "LATE" | "SUBMITTED";

export type SubmissionStatusInput = {
  submittedAt: Date | string;
  dueDate: Date | string;
  gradedAt?: Date | string | null;
};

export function getSubmissionStatus({
  submittedAt,
  dueDate,
  gradedAt,
}: SubmissionStatusInput): SubmissionStatus {
  if (gradedAt !== null && gradedAt !== undefined) {
    return "GRADED";
  }

  const submittedTime =
    submittedAt instanceof Date ? submittedAt.getTime() : new Date(submittedAt).getTime();
  const dueTime = dueDate instanceof Date ? dueDate.getTime() : new Date(dueDate).getTime();

  if (Number.isNaN(submittedTime) || Number.isNaN(dueTime)) {
    throw new Error("Invalid submission or due date");
  }

  if (submittedTime > dueTime) {
    return "LATE";
  }

  return "SUBMITTED";
}
