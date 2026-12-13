import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

const { useFormStatus } = vi.hoisted(() => ({
  useFormStatus: vi.fn(),
}));

vi.mock("react-dom", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-dom")>();
  return { ...actual, useFormStatus };
});

import { SignOutButton } from "../_components/sign-out-button";

describe("sign-out button", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows a disabled loading state while the sign-out action is pending", () => {
    useFormStatus.mockReturnValue({ pending: true });

    render(
      <form>
        <SignOutButton />
      </form>,
    );

    expect(screen.getByRole("button", { name: "Keluar" })).toBeDisabled();
  });

  it("shows the normal sign-out label while idle", () => {
    useFormStatus.mockReturnValue({ pending: false });

    render(
      <form>
        <SignOutButton />
      </form>,
    );

    expect(screen.getByRole("button", { name: "Keluar" })).toBeEnabled();
  });
});
