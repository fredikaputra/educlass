import { describe, expect, it } from "vite-plus/test";

import { formatGoogleCalendarUtcDate, getGoogleCalendarUrl } from "@/src/lib/calendar";

describe("google calendar deadline link helper", () => {
  it("builds a valid Google Calendar template URL with UTC dates", () => {
    const dueDate = new Date("2026-12-30T16:59:59.000Z");
    const result = getGoogleCalendarUrl({
      title: "Analisis Kompleksitas",
      dueDate,
      courseCode: "CS101",
      courseTitle: "Algoritma",
      description: "Kumpulkan laporan PDF.",
    });

    const url = new URL(result);

    expect(url.origin + url.pathname).toBe("https://calendar.google.com/calendar/render");
    expect(url.searchParams.get("action")).toBe("TEMPLATE");
    expect(url.searchParams.get("text")).toBe("[CS101] Analisis Kompleksitas");
    expect(url.searchParams.get("dates")).toBe("20261230T155959Z/20261230T165959Z");
    expect(url.searchParams.get("details")).toBe(
      "Mata Kuliah: Algoritma\n\nKumpulkan laporan PDF.",
    );
  });

  it("converts timezone-offset strings to UTC and formats YYYYMMDDTHHMMSSZ", () => {
    const result = getGoogleCalendarUrl({
      title: "Tugas Akhir",
      dueDate: "2026-12-30T23:59:59+07:00",
    });

    const url = new URL(result);
    expect(url.searchParams.get("dates")).toBe("20261230T155959Z/20261230T165959Z");
    expect(formatGoogleCalendarUtcDate(new Date("2026-01-05T04:05:09.000Z"))).toBe(
      "20260105T040509Z",
    );
  });

  it("properly URL-encodes special characters in title and details", () => {
    const result = getGoogleCalendarUrl({
      title: "Kuis #1 & Evaluasi?",
      dueDate: "2026-12-30T10:00:00.000Z",
      description: "Gunakan A & B = C\nBaris kedua?",
    });

    expect(result).toContain("text=Kuis+%231+%26+Evaluasi%3F");
    const url = new URL(result);
    expect(url.searchParams.get("text")).toBe("Kuis #1 & Evaluasi?");
    expect(url.searchParams.get("details")).toBe("Gunakan A & B = C\nBaris kedua?");
  });

  it("omits details when courseTitle and description are missing or blank", () => {
    const result = getGoogleCalendarUrl({
      title: "Tugas Singkat",
      dueDate: new Date("2026-12-30T10:00:00.000Z"),
      courseTitle: "   ",
      description: "",
    });

    const url = new URL(result);
    expect(url.searchParams.has("details")).toBe(false);
    expect(url.searchParams.get("text")).toBe("Tugas Singkat");
  });

  it("throws when dueDate is invalid", () => {
    expect(() =>
      getGoogleCalendarUrl({
        title: "Invalid",
        dueDate: "not-a-date",
      }),
    ).toThrow("Invalid due date");
  });
});
