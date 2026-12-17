import "@testing-library/jest-dom/vitest";
import { vi } from "vite-plus/test";

vi.mock("server-only", () => ({}));
