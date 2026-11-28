export type Vec2 = { x: number; y: number };
export type ReleaseChallenge = { id: number; radius: number; angularSpeed: number; direction: 1 | -1; solutionAngle: number; target: Vec2; targetRadius: number; flightTime: number };
const radians = (degrees: number) => degrees * Math.PI / 180;
const positiveAngle = (angle: number) => ((angle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
export function releaseVelocity(radius: number, angularSpeed: number, direction: 1 | -1, angle: number): Vec2 {
  return { x: -direction * angularSpeed * radius * Math.sin(angle), y: direction * angularSpeed * radius * Math.cos(angle) };
}
export const releaseChallenges: ReleaseChallenge[] = [25, 115, 215, 300, 160].map((degrees, id) => {
  const radius = 4 + id * .3;
  const angularSpeed = .8 + id * .15;
  const direction = (id % 2 === 0 ? 1 : -1) as 1 | -1;
  const solutionAngle = radians(degrees);
  const velocity = releaseVelocity(radius, angularSpeed, direction, solutionAngle);
  const targetTime = 1.7 + id * .12;
  return { id, radius, angularSpeed, direction, solutionAngle, target: { x: radius * Math.cos(solutionAngle) + velocity.x * targetTime, y: radius * Math.sin(solutionAngle) + velocity.y * targetTime }, targetRadius: 1.3 - id * .2, flightTime: 4 };
});
export function releaseTime(challenge: ReleaseChallenge, angle: number): number {
  const sweep = positiveAngle(challenge.direction * angle);
  return (sweep < 1e-9 ? 2 * Math.PI : sweep) / challenge.angularSpeed;
}
export function capsuleState(challenge: ReleaseChallenge, angle: number, time: number, manualReleaseTime?: number) {
  const releasedAt = manualReleaseTime ?? releaseTime(challenge, angle);
  const actualAngle = manualReleaseTime === undefined ? angle : challenge.direction * challenge.angularSpeed * manualReleaseTime;
  if (time < releasedAt) {
    const phase = challenge.direction * challenge.angularSpeed * time;
    return { position: { x: challenge.radius * Math.cos(phase), y: challenge.radius * Math.sin(phase) }, velocity: releaseVelocity(challenge.radius, challenge.angularSpeed, challenge.direction, phase), released: false };
  }
  const velocity = releaseVelocity(challenge.radius, challenge.angularSpeed, challenge.direction, actualAngle);
  const dt = time - releasedAt;
  return { position: { x: challenge.radius * Math.cos(actualAngle) + velocity.x * dt, y: challenge.radius * Math.sin(actualAngle) + velocity.y * dt }, velocity, released: true };
}
export function evaluateRelease(challenge: ReleaseChallenge, angle: number) {
  const origin = { x: challenge.radius * Math.cos(angle), y: challenge.radius * Math.sin(angle) };
  const velocity = releaseVelocity(challenge.radius, challenge.angularSpeed, challenge.direction, angle);
  const speedSquared = velocity.x ** 2 + velocity.y ** 2;
  const targetTime = Math.max(0, ((challenge.target.x - origin.x) * velocity.x + (challenge.target.y - origin.y) * velocity.y) / speedSquared);
  const missDistance = Math.hypot(origin.x + velocity.x * targetTime - challenge.target.x, origin.y + velocity.y * targetTime - challenge.target.y);
  return { success: targetTime <= challenge.flightTime && missDistance <= challenge.targetRadius, missDistance, targetTime, velocity };
}

export type SpinSettings = { radiusA: number; omegaA: number };
export type SpinChallenge = { id: number; title: string; instructions: string; radiusA: number; omegaA: number; radiusB: number; omegaB: number; adjustable: readonly ('radiusA' | 'omegaA')[]; solution: SpinSettings; relationship: 'period' | 'speed' | 'double-acceleration' | 'double-speed' | 'speed-and-acceleration' };
export const spinChallenges: SpinChallenge[] = [
  { id: 0, title: 'Synchronize the periods', instructions: 'Adjust only A’s angular speed so both robots have the same period, despite their different radii.', radiusA: 3, omegaA: .6, radiusB: 5, omegaB: 1.2, adjustable: ['omegaA'], solution: { radiusA: 3, omegaA: 1.2 }, relationship: 'period' },
  { id: 1, title: 'Match tangential speeds', instructions: 'Robot A is closer to its center. Adjust only A’s angular speed to match B’s tangential speed.', radiusA: 2, omegaA: 1, radiusB: 5, omegaB: .8, adjustable: ['omegaA'], solution: { radiusA: 2, omegaA: 2 }, relationship: 'speed' },
  { id: 2, title: 'Double the inward acceleration', instructions: 'Keep both angular speeds fixed. Adjust only A’s radius until its centripetal acceleration is twice B’s.', radiusA: 2, omegaA: 1.2, radiusB: 3, omegaB: 1, adjustable: ['radiusA'], solution: { radiusA: 25 / 6, omegaA: 1.2 }, relationship: 'double-acceleration' },
  { id: 3, title: 'Double speed without changing angular speed', instructions: 'Both platforms have the same fixed angular speed. Adjust A’s radius until A moves twice as fast as B.', radiusA: 3, omegaA: .9, radiusB: 2.5, omegaB: .9, adjustable: ['radiusA'], solution: { radiusA: 5, omegaA: .9 }, relationship: 'double-speed' },
  { id: 4, title: 'Equal speed, twice the acceleration', instructions: 'Adjust A’s radius and angular speed. Match B’s tangential speed while making A’s centripetal acceleration twice B’s.', radiusA: 3, omegaA: 1, radiusB: 4, omegaB: 1, adjustable: ['radiusA', 'omegaA'], solution: { radiusA: 2, omegaA: 2 }, relationship: 'speed-and-acceleration' },
];
export function spinMetrics(radius: number, omega: number) {
  return { speed: omega * radius, period: 2 * Math.PI / omega, acceleration: omega ** 2 * radius };
}
const close = (actual: number, expected: number) => Math.abs(actual - expected) <= Math.abs(expected) * .04 + 1e-9;
export function evaluateSpin(challenge: SpinChallenge, settings: SpinSettings) {
  const a = spinMetrics(settings.radiusA, settings.omegaA);
  const b = spinMetrics(challenge.radiusB, challenge.omegaB);
  const relation = challenge.relationship;
  const success = relation === 'period' ? close(a.period, b.period) : relation === 'speed' ? close(a.speed, b.speed) : relation === 'double-acceleration' ? close(a.acceleration, 2 * b.acceleration) : relation === 'double-speed' ? close(a.speed, 2 * b.speed) : close(a.speed, b.speed) && close(a.acceleration, 2 * b.acceleration);
  return { success, a, b };
}
