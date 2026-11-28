import { describe, expect, it } from 'vitest';
import { capsuleState, evaluateRelease, evaluateSpin, releaseChallenges, releaseTime, releaseVelocity, spinChallenges } from '../physics/circularReleaseSpinGames';

describe('capsule release physics', () => {
  it.each(releaseChallenges)('makes target $id reachable on its forward tangent', (challenge) => {
    expect(evaluateRelease(challenge, challenge.solutionAngle).success).toBe(true);
    expect(evaluateRelease(challenge, challenge.solutionAngle + Math.PI).success).toBe(false);
    const atRelease = releaseTime(challenge, challenge.solutionAngle);
    const state = capsuleState(challenge, challenge.solutionAngle, atRelease);
    const radius = state.position;
    expect(radius.x * state.velocity.x + radius.y * state.velocity.y).toBeCloseTo(0);
    expect(Math.hypot(state.velocity.x, state.velocity.y)).toBeCloseTo(challenge.radius * challenge.angularSpeed);
    const later = capsuleState(challenge, challenge.solutionAngle, atRelease + 2);
    expect(later.velocity).toEqual(state.velocity);
    expect(later.position.x).toBeCloseTo(radius.x + 2 * state.velocity.x);
    expect(later.position.y).toBeCloseTo(radius.y + 2 * state.velocity.y);
    expect(capsuleState(challenge, challenge.solutionAngle, atRelease - .00001).position.x).toBeCloseTo(radius.x, 3);
  });
  it('uses the actual instantaneous angle and direction for a manual release', () => {
    const challenge = releaseChallenges[1];
    const manualTime = 1.4;
    const angle = challenge.direction * challenge.angularSpeed * manualTime;
    const state = capsuleState(challenge, 0, manualTime + 1, manualTime);
    expect(state.velocity).toEqual(releaseVelocity(challenge.radius, challenge.angularSpeed, challenge.direction, angle));
    expect(state.position.x).toBeCloseTo(challenge.radius * Math.cos(angle) + state.velocity.x);
  });
});
describe('spin platform comparison physics', () => {
  it.each(spinChallenges)('has an achievable permitted setup for challenge $id', (challenge) => {
    expect(evaluateSpin(challenge, challenge.solution).success).toBe(true);
    expect(challenge.solution.radiusA).toBeGreaterThanOrEqual(1);
    expect(challenge.solution.radiusA).toBeLessThanOrEqual(6);
    expect(challenge.solution.omegaA).toBeGreaterThanOrEqual(.3);
    expect(challenge.solution.omegaA).toBeLessThanOrEqual(3);
    if (!challenge.adjustable.includes('radiusA')) expect(challenge.solution.radiusA).toBe(challenge.radiusA);
    if (!challenge.adjustable.includes('omegaA')) expect(challenge.solution.omegaA).toBe(challenge.omegaA);
    expect(evaluateSpin(challenge, { radiusA: challenge.radiusA, omegaA: challenge.omegaA }).success).toBe(false);
  });
  it('enforces both relationships in the combined challenge and squared angular dependence', () => {
    const challenge = spinChallenges[4];
    const equalOnly = evaluateSpin(challenge, { radiusA: 4, omegaA: 1 });
    expect(equalOnly.a.speed).toBe(equalOnly.b.speed);
    expect(equalOnly.success).toBe(false);
    const result = evaluateSpin(challenge, challenge.solution);
    expect(result.a.acceleration).toBeCloseTo(2 * result.b.acceleration);
  });
});
