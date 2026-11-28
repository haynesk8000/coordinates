export type WheelSettings = { radius: number; omega: number };
export type WheelChallenge = {
  instruction: string; radius: number; duration: number;
  control: 'omega' | 'rpm' | 'both';
  target: { period?: number; revolutions?: number; speed?: number; rpm?: number };
};
export const wheelChallenges: readonly WheelChallenge[] = [
  { instruction: 'Complete one revolution in 12 simulated seconds.', radius: 6, duration: 12, control: 'omega', target: { period: 12 } },
  { instruction: 'Complete four revolutions in 30 simulated seconds.', radius: 6, duration: 30, control: 'omega', target: { revolutions: 4 } },
  { instruction: 'Give the highlighted passenger a tangential speed of 3 m/s on a 4 m radius wheel.', radius: 4, duration: 12, control: 'omega', target: { speed: 3 } },
  { instruction: 'Use revolutions per minute to complete two revolutions in 15 simulated seconds.', radius: 5, duration: 15, control: 'rpm', target: { rpm: 8, revolutions: 2 } },
  { instruction: 'Choose both radius and angular speed for a 10 s period and a passenger speed of 4 m/s.', radius: 5, duration: 10, control: 'both', target: { period: 10, speed: 4 } },
];
export function wheelMeasurements(settings: WheelSettings, seconds: number) {
  return { period: 2 * Math.PI / settings.omega, frequency: settings.omega / (2 * Math.PI), speed: settings.omega * settings.radius, rpm: settings.omega * 60 / (2 * Math.PI), revolutions: settings.omega * seconds / (2 * Math.PI), angle: settings.omega * seconds };
}
export function wheelSuccess(challenge: WheelChallenge, settings: WheelSettings): boolean {
  if (![settings.radius, settings.omega].every(value => Number.isFinite(value) && value > 0)) return false;
  const measured = wheelMeasurements(settings, challenge.duration);
  return (Object.entries(challenge.target) as Array<[keyof WheelChallenge['target'], number]>).every(([quantity, target]) => Math.abs(measured[quantity] - target) <= (quantity === 'period' ? .15 : quantity === 'rpm' ? .1 : .05));
}
export function wheelSolution(challenge: WheelChallenge): WheelSettings {
  const omega = challenge.target.period ? 2 * Math.PI / challenge.target.period : challenge.target.rpm ? challenge.target.rpm * 2 * Math.PI / 60 : challenge.target.revolutions ? challenge.target.revolutions * 2 * Math.PI / challenge.duration : challenge.target.speed! / challenge.radius;
  return { radius: challenge.target.speed && challenge.control === 'both' ? challenge.target.speed / omega : challenge.radius, omega };
}

export type RacewayChallenge = { radius: number; mass: number; maxFriction: number; maxLapTime: number };
export const racewayChallenges: readonly RacewayChallenge[] = [
  { radius: 50, mass: 800, maxFriction: 6400, maxLapTime: 22 },
  { radius: 40, mass: 900, maxFriction: 7200, maxLapTime: 17 },
  { radius: 30, mass: 1000, maxFriction: 6000, maxLapTime: 15 },
  { radius: 25, mass: 1100, maxFriction: 5500, maxLapTime: 15 },
  { radius: 20, mass: 1200, maxFriction: 4800, maxLapTime: 15 },
];
export function racewaySpeedRange(challenge: RacewayChallenge) {
  return { min: 2 * Math.PI * challenge.radius / challenge.maxLapTime, max: Math.sqrt(challenge.maxFriction * challenge.radius / challenge.mass) };
}
export function racewayAttempt(challenge: RacewayChallenge, speed: number) {
  const acceleration = speed * speed / challenge.radius;
  const force = challenge.mass * acceleration;
  const lapTime = speed > 0 ? 2 * Math.PI * challenge.radius / speed : Infinity;
  const safe = Number.isFinite(speed) && speed > 0 && force <= challenge.maxFriction + 1e-8;
  return { acceleration, force, lapTime, safe, success: safe && lapTime <= challenge.maxLapTime + 1e-8 };
}
/** At inadequate grip the car leaves at the initial tangent; no fictitious outward force. */
export function racewayPosition(challenge: RacewayChallenge, speed: number, seconds: number) {
  const attempt = racewayAttempt(challenge, speed);
  const angle = speed / challenge.radius * seconds;
  return attempt.safe
    ? { x: challenge.radius * Math.cos(angle), y: challenge.radius * Math.sin(angle), vx: -speed * Math.sin(angle), vy: speed * Math.cos(angle), ax: -attempt.acceleration * Math.cos(angle), ay: -attempt.acceleration * Math.sin(angle) }
    : { x: challenge.radius, y: speed * seconds, vx: 0, vy: speed, ax: 0, ay: 0 };
}
