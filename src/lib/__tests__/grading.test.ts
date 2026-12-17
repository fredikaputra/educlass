import { describe, expect, it } from "vite-plus/test";

import { calculateEqualWeightScore } from "@/src/lib/grading";

describe("calculateEqualWeightScore", () => {
  it("computes and rounds the equal-weight average for 3 criteria out of 100", () => {
    expect(calculateEqualWeightScore([80, 90, 95], 100)).toBe(88);
    expect(calculateEqualWeightScore([80, 90, 96], 100)).toBe(89);
    expect(calculateEqualWeightScore([90, 90, 90], 100)).toBe(90);
  });

  it("scales and rounds scores accurately when maxScore is 50", () => {
    expect(calculateEqualWeightScore([100, 100, 0], 50)).toBe(33);
    expect(calculateEqualWeightScore([75, 75, 75], 50)).toBe(38);
    expect(calculateEqualWeightScore([29], 50)).toBe(15);
  });

  it("handles 0 and 100 boundary scores", () => {
    expect(calculateEqualWeightScore([0, 0, 0], 100)).toBe(0);
    expect(calculateEqualWeightScore([0, 0], 50)).toBe(0);
    expect(calculateEqualWeightScore([100, 100, 100], 100)).toBe(100);
    expect(calculateEqualWeightScore([100, 100, 100], 50)).toBe(50);
  });

  it("rejects empty criterion lists, out-of-range scores, and invalid maxScore", () => {
    expect(() => calculateEqualWeightScore([], 100)).toThrow(
      "At least one criterion score is required",
    );
    expect(() => calculateEqualWeightScore([-1, 80], 100)).toThrow(
      "Each criterion score must be a number between 0 and 100",
    );
    expect(() => calculateEqualWeightScore([101, 80], 100)).toThrow(
      "Each criterion score must be a number between 0 and 100",
    );
    expect(() => calculateEqualWeightScore([Number.NaN], 100)).toThrow(
      "Each criterion score must be a number between 0 and 100",
    );
    expect(() => calculateEqualWeightScore([Number.POSITIVE_INFINITY], 100)).toThrow(
      "Each criterion score must be a number between 0 and 100",
    );
    expect(() => calculateEqualWeightScore([80, 90], 0)).toThrow(
      "Max score must be a positive number",
    );
    expect(() => calculateEqualWeightScore([80, 90], -10)).toThrow(
      "Max score must be a positive number",
    );
    expect(() => calculateEqualWeightScore([80, 90], Number.NaN)).toThrow(
      "Max score must be a positive number",
    );
  });
});
