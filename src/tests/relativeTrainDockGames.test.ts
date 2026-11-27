import { describe, expect, it } from 'vitest';
import { canTransfer, trainChallenges, trainMeeting, trainPrediction, trainState } from '../physics/relativeTrainDockGames';

describe('truck transfer physics', () => {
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
