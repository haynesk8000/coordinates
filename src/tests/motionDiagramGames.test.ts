import { describe, expect, it } from 'vitest';
import { linearMotionAtTime } from '../physics/learningModules';
import {
  distanceTraveled, generateDeliveryChallenge, generateGraphMatchChallenge, generateMissingDotChallenge, generateMissingDotSet,
  generateTurnaroundChallenge, generateVectorRepairChallenge, MOTION_GAME_POSITION_RANGE,
  MOTION_GAME_VELOCITY_RANGE, reachesTurnaroundTarget, turnaroundFor,
} from '../physics/motionDiagramGames';

const seededRandom = (seed: number) => () => {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
};

describe('motion diagram game physics', () => {
  it('always provides exactly three ordered missing-dot patterns without reversals or adaptive sampling', () => {
    const rng = seededRandom(309);
    for (let attempt = 0; attempt < 100; attempt += 1) {
      const problems = generateMissingDotSet(rng);
      expect(problems).toHaveLength(3);
      expect(problems.map((problem) => problem.motionKind)).toEqual(['constant', 'speeding', 'slowing']);
      for (const problem of problems) {
        expect(problem.samples).toHaveLength(5);
        expect(problem.interval).toBe(1);
        expect(problem.duration).toBe(4);
        expect(problem.answer).toBe(problem.samples[problem.missingIndex].position);
        const positions = problem.samples.map((sample) => sample.position);
        expect(problem.positionMin).toBe(Math.min(...positions));
        expect(problem.positionMax).toBe(Math.max(...positions));
        const direction = Math.sign(problem.inputs.initialVelocity);
        expect(problem.samples.every((sample) => Math.sign(sample.velocity) === direction)).toBe(true);
        const gaps = positions.slice(1).map((position, index) => direction * (position - positions[index]));
        expect(gaps.every((gap) => gap > 0)).toBe(true);
        // Even the smallest gap occupies at least 9% of the diagram's actual spatial span.
        expect(Math.min(...gaps) / (problem.positionMax - problem.positionMin)).toBeGreaterThan(0.09);
        for (let index = 1; index < gaps.length; index += 1) {
          if (problem.motionKind === 'constant') expect(gaps[index]).toBe(gaps[index - 1]);
          if (problem.motionKind === 'speeding') expect(gaps[index]).toBeGreaterThan(gaps[index - 1]);
          if (problem.motionKind === 'slowing') expect(gaps[index]).toBeLessThan(gaps[index - 1]);
        }
      }
    }
  });

  it('counts the exact path through an unsampled reversal in either direction', () => {
    for (const sign of [-1, 1]) {
      const inputs = { initialPosition: 7, initialVelocity: sign * 2.5, acceleration: -sign };
      // Turn at 2.5 s: travel 3.125 m outward and 6.125 m back by 6 s.
      expect(distanceTraveled(inputs, 6)).toBeCloseTo(9.25);
      expect(linearMotionAtTime(inputs, 6).position - inputs.initialPosition).toBe(-sign * 3);
      expect(distanceTraveled(inputs, 2)).toBe(3);
      expect(distanceTraveled(inputs, 2.5)).toBe(3.125);
    }
  });

  it('handles rest, steady motion, and future-only turnarounds', () => {
    expect(distanceTraveled({ initialPosition: 3, initialVelocity: 0, acceleration: 0 }, 8)).toBe(0);
    expect(distanceTraveled({ initialPosition: 3, initialVelocity: -2, acceleration: 0 }, 8)).toBe(16);
    expect(turnaroundFor({ initialPosition: 0, initialVelocity: 2, acceleration: 1 })).toBeNull();
    expect(turnaroundFor({ initialPosition: 0, initialVelocity: 0, acceleration: 1 })).toBeNull();
    expect(turnaroundFor({ initialPosition: 0, initialVelocity: 2, acceleration: 0 })).toBeNull();
    expect(() => distanceTraveled({ initialPosition: 0, initialVelocity: 1, acceleration: 0 }, -1)).toThrow(RangeError);
    expect(() => distanceTraveled({ initialPosition: 0, initialVelocity: 1, acceleration: 0 }, Infinity)).toThrow(RangeError);
  });

  it('requires a future turnaround at the beacon within the available time', () => {
    const solution = { initialPosition: 0, initialVelocity: 4, acceleration: -1 };
    expect(reachesTurnaroundTarget(solution, 8)).toBe(true);
    expect(reachesTurnaroundTarget(solution, 8.3)).toBe(false);
    expect(reachesTurnaroundTarget(solution, 8, 0.25, 3)).toBe(false);
    expect(reachesTurnaroundTarget({ ...solution, acceleration: 0 }, 8)).toBe(false);
    expect(reachesTurnaroundTarget({ ...solution, acceleration: 1 }, 8)).toBe(false);
  });

  it('generates uniquely answerable challenges inside the same fixed physical scales at every level', () => {
    const rng = seededRandom(173);
    for (let level = 0; level <= 5; level += 1) {
      for (let attempt = 0; attempt < 80; attempt += 1) {
        const missing = generateMissingDotChallenge(level, rng);
        const match = generateGraphMatchChallenge(level, rng);
        const treasure = generateTurnaroundChallenge(level, rng);
        const vector = generateVectorRepairChallenge(level, rng);
        const delivery = generateDeliveryChallenge(level, rng);
        for (const challenge of [missing, match, treasure, vector, delivery]) {
          for (const [index, sample] of challenge.samples.entries()) {
            expect(sample.time).toBeCloseTo(index * challenge.interval);
            expect(sample).toEqual({ time: sample.time, ...linearMotionAtTime(challenge.inputs, sample.time) });
            expect(sample.position).toBeGreaterThanOrEqual(MOTION_GAME_POSITION_RANGE[0]);
            expect(sample.position).toBeLessThanOrEqual(MOTION_GAME_POSITION_RANGE[1]);
            expect(sample.velocity).toBeGreaterThanOrEqual(MOTION_GAME_VELOCITY_RANGE[0]);
            expect(sample.velocity).toBeLessThanOrEqual(MOTION_GAME_VELOCITY_RANGE[1]);
          }
        }
        expect(missing.answer).toBe(missing.samples[missing.missingIndex].position);
        expect(missing.missingIndex).toBeGreaterThan(0);
        expect(missing.missingIndex).toBeLessThan(missing.samples.length - 1);
        expect(new Set(missing.choices).size).toBe(4);
        expect(missing.choices.filter((position) => position === missing.answer)).toHaveLength(1);

        const graphSignatures = match.options.map((option) => JSON.stringify(option.samples));
        expect(new Set(graphSignatures).size).toBe(4);
        expect(match.options.find((option) => option.id === match.answerId)?.samples).toEqual(match.samples);
        for (const option of match.options) {
          expect(option.samples.every((sample) => Math.abs(sample.position) <= 24 && Math.abs(sample.velocity) <= 8)).toBe(true);
        }

        expect(reachesTurnaroundTarget(treasure.inputs, treasure.targetPosition)).toBe(true);
        expect(linearMotionAtTime(treasure.inputs, treasure.targetTime).velocity).toBe(0);

        const focused = vector.samples[vector.focusIndex];
        const correctVector = vector.choices.find((option) => option.id === vector.answerId)!;
        expect(correctVector.velocity * correctVector.velocityMagnitude).toBeCloseTo(focused.velocity);
        expect(correctVector.acceleration * correctVector.accelerationMagnitude).toBeCloseTo(focused.acceleration);
        expect(vector.choices.filter((option) =>
          option.velocity * option.velocityMagnitude === focused.velocity &&
          option.acceleration * option.accelerationMagnitude === focused.acceleration)).toHaveLength(1);

        expect(delivery.distance).toBeGreaterThan(Math.abs(delivery.displacement));
        expect(delivery.choices.filter((option) => option.distance === delivery.distance && option.displacement === delivery.displacement)).toHaveLength(1);
        expect(delivery.choices.find((option) => option.id === delivery.answerId)).toMatchObject({ displacement: delivery.displacement, distance: delivery.distance });
      }
    }
  });
});
