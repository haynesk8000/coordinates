import { describe, expect, it } from 'vitest';
import { riverChallenges, travelAttempt } from '../physics/relativeTravelGames';

describe('River Rescue motion challenges', () => {
  it('has five distinct solvable challenges', () => {
    expect(riverChallenges).toHaveLength(5);
    expect(new Set(riverChallenges.map(c => `${c.windX},${c.targetX}`)).size).toBe(5);
    for (const challenge of riverChallenges) {
      const attempt = travelAttempt(challenge, challenge.solutionHeading, challenge.speed);
      expect(attempt.success).toBe(true);
      expect(attempt.time).toBeGreaterThan(0);
      expect(attempt.landingX).toBeCloseTo(challenge.targetX, 8);
      expect(attempt.groundX).toBeCloseTo(attempt.vehicleX + challenge.windX);
      expect(attempt.groundY).toBeCloseTo(attempt.vehicleY + challenge.windY);
    }
  });
  it('evaluates success from water and boat velocities without a prediction', () => {
    const challenge = { distance: 100, targetX: 0, tolerance: 5, windX: 2, windY: 0, speed: 5, solutionHeading: 0 };
    const downstream = travelAttempt(challenge, 0, 5);
    expect(downstream.landingX).toBeCloseTo(40);
    expect(downstream.success).toBe(false);
    const compensated = travelAttempt(challenge, Math.asin(-2 / 5) * 180 / Math.PI, 5);
    expect(compensated.success).toBe(true);
    expect(compensated.groundX).toBeCloseTo(0);
    expect(travelAttempt(challenge, -60, 5).landingX).toBeLessThan(0);
  });
  it('rejects a path that cannot reach the opposite bank', () => {
    const attempt = travelAttempt(riverChallenges[0], 180, 5);
    expect(attempt.reachesLine).toBe(false);
    expect(attempt.success).toBe(false);
  });
});
