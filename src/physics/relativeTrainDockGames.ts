export type MotionVector = { x: number; y: number };
export type TrainChallenge = { id: number; gap: number; velocityB: number; zone: number; zoneTolerance: number; solutionVelocityA: number };
export const trainChallenges: TrainChallenge[] = [
  { id: 0, gap: 30, velocityB: 3, zone: 60, zoneTolerance: 12, solutionVelocityA: 6 },
  { id: 1, gap: 40, velocityB: 2, zone: 60, zoneTolerance: 10, solutionVelocityA: 6 },
  { id: 2, gap: 48, velocityB: -2, zone: 24, zoneTolerance: 9, solutionVelocityA: 2 },
  { id: 3, gap: -36, velocityB: -2, zone: -60, zoneTolerance: 8, solutionVelocityA: -5 },
  { id: 4, gap: 60, velocityB: -3, zone: 30, zoneTolerance: 7, solutionVelocityA: 3 },
];
export function trainState(challenge: TrainChallenge, velocityA: number, time: number, frame: 'ground' | 'A' | 'B' = 'ground') {
  const xA = velocityA * time;
  const xB = challenge.gap + challenge.velocityB * time;
  const offset = frame === 'A' ? xA : frame === 'B' ? xB : 0;
  const frameVelocity = frame === 'A' ? velocityA : frame === 'B' ? challenge.velocityB : 0;
  return { xA: xA - offset, xB: xB - offset, zone: challenge.zone - offset, velocityA: velocityA - frameVelocity, velocityB: challenge.velocityB - frameVelocity, separation: xB - xA };
}
export function trainMeeting(challenge: TrainChallenge, velocityA: number) {
  const relativeVelocity = velocityA - challenge.velocityB;
  const time = relativeVelocity === 0 ? Infinity : challenge.gap / relativeVelocity;
  return { time, position: velocityA * time, achievable: time > 0 && Number.isFinite(time) };
}
export function canTransfer(challenge: TrainChallenge, velocityA: number, time: number) {
  const state = trainState(challenge, velocityA, time);
  return Math.abs(state.separation) <= 6 && Math.abs((state.xA + state.xB) / 2 - challenge.zone) <= challenge.zoneTolerance;
}
export function trainPrediction(challenge: TrainChallenge, velocityA: number) {
  const closing = Math.sign(challenge.gap) * (velocityA - challenge.velocityB);
  return closing === 0 ? 'Maintain separation' : closing > 0 ? 'Approach' : 'Separate';
}
export type DockChallenge = { id: number; ship: MotionVector; station: MotionVector; stationVelocity: MotionVector; tolerance: number; safeSpeed: number };
export const dockChallenges: DockChallenge[] = [
  { id: 0, ship: { x: 0, y: 0 }, station: { x: 24, y: 0 }, stationVelocity: { x: 1, y: 0 }, tolerance: 4, safeSpeed: .6 },
  { id: 1, ship: { x: 0, y: 0 }, station: { x: -32, y: 0 }, stationVelocity: { x: -1, y: 0 }, tolerance: 3, safeSpeed: .5 },
  { id: 2, ship: { x: 0, y: 0 }, station: { x: 32, y: 16 }, stationVelocity: { x: 1, y: 1 }, tolerance: 3, safeSpeed: .4 },
  { id: 3, ship: { x: 0, y: 0 }, station: { x: -40, y: 24 }, stationVelocity: { x: -1, y: 0 }, tolerance: 2.5, safeSpeed: .3 },
  { id: 4, ship: { x: 0, y: 0 }, station: { x: 40, y: -32 }, stationVelocity: { x: 1, y: -1 }, tolerance: 2, safeSpeed: .25 },
];
export function dockState(challenge: DockChallenge, velocity: MotionVector, time: number, centered = false) {
  const ship = { x: challenge.ship.x + velocity.x * time, y: challenge.ship.y + velocity.y * time };
  const station = { x: challenge.station.x + challenge.stationVelocity.x * time, y: challenge.station.y + challenge.stationVelocity.y * time };
  const relativeVelocity = { x: velocity.x - challenge.stationVelocity.x, y: velocity.y - challenge.stationVelocity.y };
  const separation = Math.hypot(ship.x - station.x, ship.y - station.y);
  const relativeSpeed = Math.hypot(relativeVelocity.x, relativeVelocity.y);
  return { ship: centered ? { x: ship.x - station.x, y: ship.y - station.y } : ship, station: centered ? { x: 0, y: 0 } : station, relativeVelocity, separation, relativeSpeed, safe: separation <= challenge.tolerance && relativeSpeed <= challenge.safeSpeed };
}
export function dockingSolution(challenge: DockChallenge): MotionVector {
  return { x: challenge.stationVelocity.x + (challenge.station.x - challenge.ship.x) / 8, y: challenge.stationVelocity.y + (challenge.station.y - challenge.ship.y) / 8 };
}
