import { describe, expect, it } from "vite-plus/test";

describe("test setup", () => {
  it("runs with jsdom and jest-dom", () => {
    const element = document.createElement("div");
    element.textContent = "EduClass";

    expect(element).toHaveTextContent("EduClass");
  });
});
