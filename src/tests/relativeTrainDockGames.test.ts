import { describe, expect, it } from 'vitest';
import { canTransfer, dockChallenges, dockingSolution, dockState, trainChallenges, trainMeeting, trainPrediction, trainState } from '../physics/relativeTrainDockGames';

describe('train transfer physics', () => {
  it.each(trainChallenges)('provides a reachable delivery zone for challenge $id', (challenge) => {
    const meeting = trainMeeting(challenge, challenge.solutionVelocityA);
    expect(meeting.achievable).toBe(true);
    expect(meeting.time).toBeLessThanOrEqual(25);
    expect(canTransfer(challenge, challenge.solutionVelocityA, meeting.time)).toBe(true);
    expect(trainPrediction(challenge, challenge.velocityB)).toBe('Maintain separation');
  });
  it('changes displayed positions and velocities while preserving the gap', () => {
    const challenge = trainChallenges[0];
    const ground = trainState(challenge, 6, 4);
    const ride = trainState(challenge, 6, 4, 'A');
    expect(ride.xA).toBe(0);
    expect(ride.velocityA).toBe(0);
    expect(ride.separation).toBe(ground.separation);
    expect(ride.velocityB).toBe(-3);
    expect(canTransfer(challenge, 6, 0)).toBe(false);
  });
});
describe('docking physics', () => {
  it.each(dockChallenges)('requires both position and safe relative speed for challenge $id', (challenge) => {
    const solution = dockingSolution(challenge);
    const reached = dockState(challenge, solution, 8);
    expect(reached.separation).toBeLessThan(.00001);
    expect(reached.safe).toBe(false);
    const initiallyMatched = dockState(challenge, challenge.stationVelocity, 0);
    expect(initiallyMatched.relativeSpeed).toBe(0);
    expect(initiallyMatched.safe).toBe(false);
    const together = { ...challenge, ship: challenge.station };
    expect(dockState(together, challenge.stationVelocity, 8).safe).toBe(true);
    const centered = dockState(challenge, solution, 4, true);
    expect(centered.station).toEqual({ x: 0, y: 0 });
    expect(centered.separation).toBe(dockState(challenge, solution, 4).separation);
  });
});
