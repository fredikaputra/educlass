import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vite-plus/test";

import { DashboardOverview } from "../_components/dashboard-overview";
import { RoleBadge } from "../_components/role-badge";

describe("dashboard overview", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders lecturer course, grading, and graded-submission metrics", () => {
    render(
      <DashboardOverview
        metrics={{ courseCount: 3, pendingCount: 5, gradedCount: 12 }}
        userRole="LECTURER"
      />,
    );

    const [courseCard, pendingCard, gradedCard] = screen.getAllByRole("article");

    expect(within(courseCard).getByRole("heading", { name: "Mata kuliah" })).toBeInTheDocument();
    expect(within(courseCard).getByText("3")).toBeInTheDocument();
    expect(
      within(pendingCard).getByRole("heading", { name: "Menunggu penilaian" }),
    ).toBeInTheDocument();
    expect(within(pendingCard).getByText("5")).toBeInTheDocument();
    expect(within(gradedCard).getByRole("heading", { name: "Sudah dinilai" })).toBeInTheDocument();
    expect(within(gradedCard).getByText("12")).toBeInTheDocument();
  });

  it("renders student enrollment and assignment metrics", () => {
    render(
      <DashboardOverview
        metrics={{ courseCount: 2, pendingCount: 4, gradedCount: 1 }}
        userRole="STUDENT"
      />,
    );

    const [courseCard, pendingCard, gradedCard] = screen.getAllByRole("article");

    expect(
      within(courseCard).getByRole("heading", { name: "Mata kuliah diikuti" }),
    ).toBeInTheDocument();
    expect(within(courseCard).getByText("2")).toBeInTheDocument();
    expect(
      within(pendingCard).getByRole("heading", { name: "Belum dikumpulkan" }),
    ).toBeInTheDocument();
    expect(within(pendingCard).getByText("4")).toBeInTheDocument();
    expect(within(gradedCard).getByRole("heading", { name: "Sudah dinilai" })).toBeInTheDocument();
    expect(within(gradedCard).getByText("1")).toBeInTheDocument();
  });

  it("shows the lecturer or student role label", () => {
    const { rerender } = render(<RoleBadge userRole="LECTURER" />);

    expect(screen.getByText("Dosen")).toBeInTheDocument();

    rerender(<RoleBadge userRole="STUDENT" />);

    expect(screen.getByText("Mahasiswa")).toBeInTheDocument();
  });

  it("renders empty-state guidance when courseCount is 0", () => {
    const { rerender } = render(
      <DashboardOverview
        metrics={{ courseCount: 0, pendingCount: 0, gradedCount: 0 }}
        userRole="LECTURER"
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Belum ada mata kuliah aktif" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Buat Mata Kuliah" })).toHaveAttribute(
      "href",
      "/courses",
    );

    rerender(
      <DashboardOverview
        metrics={{ courseCount: 0, pendingCount: 0, gradedCount: 0 }}
        userRole="STUDENT"
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Belum bergabung ke mata kuliah" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Gabung Mata Kuliah" })).toHaveAttribute(
      "href",
      "/courses",
    );
  });
});
