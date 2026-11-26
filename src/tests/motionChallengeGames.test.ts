import { describe, expect, it } from 'vitest';
import {
  MOVING_OBJECTS, MOTION_PROFILES, equalTimeSamples, generateChallenge, motionAtTime, sampleMotion,
} from '../physics/motionChallengeGames';

const signature = (profile: (typeof MOTION_PROFILES)[number]) =>
  Array.from({ length: 60 }, (_, index) => motionAtTime(profile, (index + 0.5) / 10).acceleration).join(',');

describe('motion matching challenge physics', () => {
  it('offers at least ten distinct objects and cycles them in each game', () => {
    expect(new Set(MOVING_OBJECTS.map((object) => object.id)).size).toBeGreaterThanOrEqual(10);
    expect(new Set(Array.from({ length: MOVING_OBJECTS.length }, (_, round) => generateChallenge(round, 123).object.id)).size).toBe(MOVING_OBJECTS.length);
  });

  it.each([1, 12, 999, 500000])('balances randomized answer positions and varies consecutive motions for seed %s', (seed) => {
    const challenges = Array.from({ length: 80 }, (_, round) => generateChallenge(round, seed));
    const positions = [0, 0, 0, 0];
    for (const [index, challenge] of challenges.entries()) {
      positions[challenge.correctIndex] += 1;
      expect(challenge.options).toHaveLength(4);
      expect(challenge.options[challenge.correctIndex].id).toBe(challenge.motion.id);
      expect(challenge.options.filter((option) => option.id === challenge.motion.id)).toHaveLength(1);
      // Distinct acceleration histories also distinguish all position/velocity pairs and dot trails.
      expect(new Set(challenge.options.map(signature)).size).toBe(4);
      if (index > 0) expect(challenge.motion.id).not.toBe(challenges[index - 1].motion.id);
    }
    expect(positions).toEqual([20, 20, 20, 20]);
  });

  it('always begins moving right and has positive, zero, and negative acceleration', () => {
    const accelerations = new Set<number>();
    for (const profile of MOTION_PROFILES) {
      expect(motionAtTime(profile, 0).position).toBe(0);
      expect(motionAtTime(profile, 0).velocity).toBeGreaterThan(0);
      for (const state of sampleMotion(profile)) accelerations.add(Math.sign(state.acceleration));
    }
    expect([...accelerations].sort()).toEqual([-1, 0, 1]);
  });

  it('keeps position and velocity continuous at all stage boundaries', () => {
    for (const profile of MOTION_PROFILES) {
      let boundary = 0;
      for (const stage of profile.stages.slice(0, -1)) {
        boundary += stage.duration;
        const before = motionAtTime(profile, boundary - 1e-7);
        const after = motionAtTime(profile, boundary + 1e-7);
        expect(before.position).toBeCloseTo(after.position, 4);
        expect(before.velocity).toBeCloseTo(after.velocity, 4);
      }
    }
  });

  it('position slope agrees with velocity and velocity slope agrees with acceleration', () => {
    for (const profile of MOTION_PROFILES) {
      let start = 0;
      for (const stage of profile.stages) {
        const time = start + stage.duration / 2;
        const left = motionAtTime(profile, time - 1e-4);
        const right = motionAtTime(profile, time + 1e-4);
        const state = motionAtTime(profile, time);
        expect((right.position - left.position) / 2e-4).toBeCloseTo(state.velocity, 5);
        expect((right.velocity - left.velocity) / 2e-4).toBeCloseTo(state.acceleration, 5);
        start += stage.duration;
      }
    }
  });

  it('samples diagrams at equal times and includes graph stage boundaries', () => {
    for (const profile of MOTION_PROFILES) {
      const dots = equalTimeSamples(profile);
      expect(dots.length).toBeGreaterThan(4);
      const interval = dots[1].time - dots[0].time;
      dots.slice(1).forEach((dot, index) => expect(dot.time - dots[index].time).toBeCloseTo(interval, 8));
      expect(dots.at(-1)!.time).toBe(profile.duration);
      const graph = sampleMotion(profile);
      let boundary = 0;
      for (const stage of profile.stages) {
        boundary += stage.duration;
        expect(graph.some((sample) => Math.abs(sample.time - boundary) < 1e-8)).toBe(true);
      }
    }
  });

  it('shows negative acceleration during both rightward slowing and leftward speeding up, plus stops and multistage motion', () => {
    const states = MOTION_PROFILES.flatMap((profile) => sampleMotion(profile));
    expect(states.some((state) => state.velocity > 0.1 && state.acceleration < 0)).toBe(true);
    expect(states.some((state) => state.velocity < -0.1 && state.acceleration < 0)).toBe(true);
    expect(states.some((state) => state.time > 0 && Math.abs(state.velocity) < 1e-8 && state.acceleration === 0)).toBe(true);
    expect(MOTION_PROFILES.some((profile) => profile.stages.length > 1)).toBe(true);
    expect(MOTION_PROFILES.some((profile) => profile.stages.every((stage) => stage.acceleration === 0))).toBe(true);
  });
});
