import { describe, expect, it } from "vitest";

describe("test setup", () => {
  it("runs with jsdom and jest-dom", () => {
    const element = document.createElement("div");
    element.textContent = "EduClass";

    expect(element).toHaveTextContent("EduClass");
  });
});
