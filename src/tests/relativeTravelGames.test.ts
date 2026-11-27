import { describe, expect, it } from 'vitest';
import { landingPrediction, riverChallenges, skyChallenges, trackPrediction, travelAttempt } from '../physics/relativeTravelGames';

describe('Relative Motion travel challenges', () => {
  it.each([['river', riverChallenges], ['sky', skyChallenges]] as const)('%s has five distinct solvable challenges', (_, challenges) => {
    expect(challenges).toHaveLength(5);
    expect(new Set(challenges.map(c => `${c.windX},${c.windY},${c.targetX}`)).size).toBe(5);
    for (const challenge of challenges) {
      const attempt = travelAttempt(challenge, challenge.solutionHeading, challenge.speed);
      expect(attempt.success).toBe(true);
      expect(attempt.time).toBeGreaterThan(0);
      expect(attempt.landingX).toBeCloseTo(challenge.targetX, 8);
      expect(attempt.groundX).toBeCloseTo(attempt.vehicleX + challenge.windX);
      expect(attempt.groundY).toBeCloseTo(attempt.vehicleY + challenge.windY);
    }
  });

  it('evaluates landing and signed ground-track predictions from velocity addition', () => {
    const challenge = { distance: 100, targetX: 0, tolerance: 5, windX: 2, windY: 0, speed: 5, solutionHeading: 0 };
    const downstream = travelAttempt(challenge, 0, 5);
    expect(downstream.landingX).toBeCloseTo(40);
    expect(landingPrediction(downstream, 0, 5)).toBe('downstream');
    expect(trackPrediction(downstream)).toBe('east');
    const compensated = travelAttempt(challenge, Math.asin(-2 / 5) * 180 / Math.PI, 5);
    expect(compensated.success).toBe(true);
    expect(trackPrediction(compensated)).toBe('north');
    expect(landingPrediction(compensated, 0, 5)).toBe('inside');
    expect(trackPrediction(travelAttempt(challenge, -60, 5))).toBe('west');
  });

  it('rejects paths that cannot reach the opposite bank or checkpoint line', () => {
    const attempt = travelAttempt({ ...skyChallenges[0], windY: -100 }, 0, 50);
    expect(attempt.reachesLine).toBe(false);
    expect(attempt.success).toBe(false);
    expect(landingPrediction(attempt, 0, 10)).toBe('no-crossing');
  });
});
