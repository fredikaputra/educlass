export type GoogleCalendarEventInput = {
  title: string;
  dueDate: Date | string;
  description?: string | null;
  courseCode?: string | null;
  courseTitle?: string | null;
};

function padTwoDigits(value: number): string {
  return String(value).padStart(2, "0");
}

export function formatGoogleCalendarUtcDate(date: Date): string {
  const year = date.getUTCFullYear();
  const month = padTwoDigits(date.getUTCMonth() + 1);
  const day = padTwoDigits(date.getUTCDate());
  const hours = padTwoDigits(date.getUTCHours());
  const minutes = padTwoDigits(date.getUTCMinutes());
  const seconds = padTwoDigits(date.getUTCSeconds());

  return `${year}${month}${day}T${hours}${minutes}${seconds}Z`;
}

export function getGoogleCalendarUrl(input: GoogleCalendarEventInput): string {
  const endDate = input.dueDate instanceof Date ? input.dueDate : new Date(input.dueDate);

  if (Number.isNaN(endDate.getTime())) {
    throw new Error("Invalid due date");
  }

  const startDate = new Date(endDate.getTime() - 60 * 60 * 1000);
  const url = new URL("https://calendar.google.com/calendar/render");
  const trimmedCode = input.courseCode?.trim();
  const trimmedTitle = input.title.trim();
  const text = trimmedCode ? `[${trimmedCode}] ${trimmedTitle}` : trimmedTitle;

  url.searchParams.set("action", "TEMPLATE");
  url.searchParams.set("text", text);
  url.searchParams.set(
    "dates",
    `${formatGoogleCalendarUtcDate(startDate)}/${formatGoogleCalendarUtcDate(endDate)}`,
  );

  const detailParts = [
    input.courseTitle?.trim() ? `Mata Kuliah: ${input.courseTitle.trim()}` : null,
    input.description?.trim() || null,
  ].filter((part): part is string => Boolean(part));

  if (detailParts.length > 0) {
    url.searchParams.set("details", detailParts.join("\n\n"));
  }

  return url.toString();
}
