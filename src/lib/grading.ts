export const MIN_CRITERION_SCORE = 0;
export const MAX_CRITERION_SCORE = 100;

/**
 * Computes the equal-weight average across criterion scores (0–100) scaled to `maxScore`.
 */
export function calculateEqualWeightScore(
  criterionScores: readonly number[],
  maxScore: number,
): number {
  if (criterionScores.length === 0) {
    throw new Error("At least one criterion score is required");
  }

  if (!Number.isFinite(maxScore) || maxScore <= 0) {
    throw new Error("Max score must be a positive number");
  }

  let total = 0;
  for (const score of criterionScores) {
    if (!Number.isFinite(score) || score < MIN_CRITERION_SCORE || score > MAX_CRITERION_SCORE) {
      throw new Error("Each criterion score must be a number between 0 and 100");
    }
    total += score;
  }

  // Multiply before dividing so IEEE-754 drift (e.g. (29 / 100) * 50) does not affect rounding.
  return Math.round((total * maxScore) / (criterionScores.length * MAX_CRITERION_SCORE));
}
