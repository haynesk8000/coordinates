export type TravelKind = 'river' | 'sky';
export type TravelChallenge = {
  distance: number;
  targetX: number;
  tolerance: number;
  windX: number;
  windY: number;
  speed: number;
  solutionHeading: number;
};
export type TravelAttempt = {
  vehicleX: number; vehicleY: number; groundX: number; groundY: number;
  time: number; landingX: number; reachesLine: boolean; success: boolean;
};

/** Heading is degrees east of north; east and north components are positive. */
export function travelAttempt(challenge: TravelChallenge, heading: number, speed: number): TravelAttempt {
  const radians = heading * Math.PI / 180;
  const vehicleX = speed * Math.sin(radians);
  const vehicleY = speed * Math.cos(radians);
  const groundX = vehicleX + challenge.windX;
  const groundY = vehicleY + challenge.windY;
  const reachesLine = groundY > 0;
  const time = reachesLine ? challenge.distance / groundY : Infinity;
  const landingX = reachesLine ? groundX * time : Infinity;
  return { vehicleX, vehicleY, groundX, groundY, time, landingX, reachesLine, success: reachesLine && Math.abs(landingX - challenge.targetX) <= challenge.tolerance };
}

function challenge(distance: number, tolerance: number, windX: number, windY: number, speed: number, solutionHeading: number): TravelChallenge {
  const draft = { distance, targetX: 0, tolerance, windX, windY, speed, solutionHeading };
  return { ...draft, targetX: travelAttempt(draft, solutionHeading, speed).landingX };
}

export const riverChallenges: TravelChallenge[] = [
  challenge(70, 18, 0.8, 0, 5, 0),
  challenge(80, 14, 1.3, 0, 5, -10),
  challenge(90, 11, 2, 0, 6, -20),
  challenge(100, 9, 2.8, 0, 6, -35),
  challenge(110, 7, 3.4, 0, 7, -45),
];
export const skyChallenges: TravelChallenge[] = [
  challenge(700, 110, 0, 12, 70, 0),
  challenge(800, 90, 0, -15, 70, 0),
  challenge(900, 70, 18, 0, 75, -15),
  challenge(1000, 55, -22, -12, 80, 20),
  challenge(1100, 40, 28, 15, 85, -25),
];

export function landingPrediction(attempt: TravelAttempt, targetX: number, tolerance: number) {
  if (!attempt.reachesLine) return 'no-crossing';
  if (Math.abs(attempt.landingX - targetX) <= tolerance) return 'inside';
  return attempt.landingX < targetX ? 'upstream' : 'downstream';
}
export function trackPrediction(attempt: TravelAttempt) {
  if (Math.abs(attempt.groundX) < 0.05) return 'north';
  return attempt.groundX < 0 ? 'west' : 'east';
}
