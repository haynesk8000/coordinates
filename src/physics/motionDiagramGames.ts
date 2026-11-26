import { linearMotionAtTime, type LinearMotionInputs } from './learningModules';

export type MotionSample = { time: number; position: number; velocity: number; acceleration: number };
export type MotionGameScenario = { inputs: LinearMotionInputs; samples: MotionSample[]; interval: number; duration: number };
export type RandomSource = () => number;
export type VectorDirection = -1 | 0 | 1;
export const MOTION_GAME_POSITION_RANGE = [-24, 24] as const;
export const MOTION_GAME_VELOCITY_RANGE = [-8, 8] as const;

const levelOf = (level: number) => Math.max(0, Math.min(5, Math.floor(level) || 0));
const pick = <T,>(values: readonly T[], rng: RandomSource): T => values[Math.floor(rng() * values.length)];
const shuffled = <T,>(values: T[], rng: RandomSource): T[] => {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(rng() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
};

export function sampleMotion(inputs: LinearMotionInputs, interval = 1, count = 5): MotionSample[] {
  return Array.from({ length: count }, (_, index) => {
    const time = index * interval;
    return { time, ...linearMotionAtTime(inputs, time) };
  });
}

const scenario = (inputs: LinearMotionInputs, level: number, duration = 4): MotionGameScenario => {
  const interval = levelOf(level) >= 3 ? 0.5 : 1;
  return { inputs, interval, duration, samples: sampleMotion(inputs, interval, Math.round(duration / interval) + 1) };
};

const motionInputs = (level: number, rng: RandomSource): LinearMotionInputs => {
  const difficulty = levelOf(level);
  const sign = difficulty >= 1 ? pick([-1, 1], rng) : 1;
  const acceleration = difficulty === 0 ? 0 : difficulty === 1 ? sign * 0.5 : pick([-1, -0.5, 0.5, 1], rng);
  return { initialPosition: difficulty >= 3 ? pick([-2, 0, 2], rng) : 0, initialVelocity: sign * pick([1, 2], rng), acceleration };
};

export type MissingDotMotionKind = 'constant' | 'speeding' | 'slowing';
export type MissingDotChallenge = MotionGameScenario & {
  missingIndex: number; choices: number[]; answer: number;
  motionKind: MissingDotMotionKind; title: string; positionMin: number; positionMax: number;
};
const missingDotProblems = [
  { motionKind: 'constant', title: 'Constant velocity' },
  { motionKind: 'speeding', title: 'Speeding up' },
  { motionKind: 'slowing', title: 'Slowing down' },
] as const;

/** Selects a problem by its place in the three-problem sequence, never by score. */
export function generateMissingDotChallenge(problemIndex: number, rng: RandomSource = Math.random): MissingDotChallenge {
  const index = Number.isFinite(problemIndex) ? ((Math.floor(problemIndex) % 3) + 3) % 3 : 0;
  const problem = missingDotProblems[index];
  const direction = pick([-1, 1], rng);
  const speed = pick([1, 2], rng);
  const inputs: LinearMotionInputs = {
    initialPosition: pick([-2, 0, 2], rng),
    initialVelocity: direction * (problem.motionKind === 'constant' ? speed + 1 : problem.motionKind === 'speeding' ? speed : speed + 4),
    acceleration: problem.motionKind === 'constant' ? 0 : direction * (problem.motionKind === 'speeding' ? 1 : -1),
  };
  const base = scenario(inputs, 0);
  const missingIndex = 1 + Math.floor(rng() * (base.samples.length - 2));
  const answer = base.samples[missingIndex].position;
  const positions = base.samples.map((sample) => sample.position);
  return { ...base, ...problem, missingIndex, answer, positionMin: Math.min(...positions), positionMax: Math.max(...positions),
    choices: shuffled([answer, answer - 1, answer + 1, answer + 2], rng) };
}

export function generateMissingDotSet(rng: RandomSource = Math.random): [MissingDotChallenge, MissingDotChallenge, MissingDotChallenge] {
  return [generateMissingDotChallenge(0, rng), generateMissingDotChallenge(1, rng), generateMissingDotChallenge(2, rng)];
}

export type GraphMatchOption = { id: string; inputs: LinearMotionInputs; samples: MotionSample[] };
export type GraphMatchChallenge = MotionGameScenario & { options: GraphMatchOption[]; answerId: string };
export function generateGraphMatchChallenge(level: number, rng: RandomSource = Math.random): GraphMatchChallenge {
  const inputs = motionInputs(level, rng);
  // These alternatives change velocity or acceleration, rather than just translating a graph.
  const alternatives = [inputs, { ...inputs, initialVelocity: -inputs.initialVelocity },
    { ...inputs, acceleration: inputs.acceleration === 0 ? 0.5 : -inputs.acceleration },
    { ...inputs, initialVelocity: inputs.initialVelocity > 0 ? inputs.initialVelocity + 1 : inputs.initialVelocity - 1 }];
  const base = scenario(inputs, level);
  const options = shuffled(alternatives.map((option, index) => ({ id: `graph-${index}`, inputs: option, samples: sampleMotion(option, base.interval, base.samples.length) })), rng);
  return { ...base, options, answerId: 'graph-0' };
}

export function turnaroundFor(inputs: LinearMotionInputs): { time: number; position: number } | null {
  if (!Number.isFinite(inputs.acceleration) || inputs.acceleration === 0) return null;
  const time = -inputs.initialVelocity / inputs.acceleration;
  if (!Number.isFinite(time) || time <= 0) return null;
  return { time, position: linearMotionAtTime(inputs, time).position };
}

export function reachesTurnaroundTarget(inputs: LinearMotionInputs, targetPosition: number, positionTolerance = 0.25, maxTime = 6): boolean {
  const turn = turnaroundFor(inputs);
  return turn !== null && turn.time <= maxTime && Math.abs(turn.position - targetPosition) <= positionTolerance;
}

export type TurnaroundChallenge = MotionGameScenario & { choices: number[]; answer: number; turnPosition: number; targetPosition: number; targetTime: number };
export function generateTurnaroundChallenge(level: number, rng: RandomSource = Math.random): TurnaroundChallenge {
  const difficulty = levelOf(level);
  const sign = difficulty >= 2 ? pick([-1, 1], rng) : 1;
  const speed = difficulty >= 3 ? pick([2, 3, 4], rng) : pick([2, 3], rng);
  const inputs = { initialPosition: 0, initialVelocity: sign * speed, acceleration: -sign };
  const turn = turnaroundFor(inputs)!;
  return { ...scenario(inputs, level, 6), answer: turn.time, turnPosition: turn.position, targetPosition: turn.position, targetTime: turn.time,
    choices: shuffled([turn.time, turn.time + 0.5, turn.time + 1, Math.max(0, turn.time - 1)], rng) };
}

export type VectorRepairOption = { id: string; velocity: VectorDirection; acceleration: VectorDirection; velocityMagnitude: number; accelerationMagnitude: number };
export type VectorRepairChallenge = MotionGameScenario & { focusIndex: number; choices: VectorRepairOption[]; answerId: string };
export function generateVectorRepairChallenge(level: number, rng: RandomSource = Math.random): VectorRepairChallenge {
  const difficulty = levelOf(level);
  // Higher levels include a zero-velocity instant with nonzero acceleration.
  const sign = pick([-1, 1], rng);
  const inputs = difficulty >= 3 ? { initialPosition: pick([-2, 0, 2], rng), initialVelocity: sign * 2, acceleration: -sign } : motionInputs(level, rng);
  const base = scenario(inputs, level);
  const focusIndex = difficulty >= 3 ? pick([2, 4, 6], rng) : 1 + Math.floor(rng() * (base.samples.length - 2));
  const sample = base.samples[focusIndex];
  const correct: VectorRepairOption = { id: 'vector-0', velocity: Math.sign(sample.velocity) as VectorDirection, acceleration: Math.sign(sample.acceleration) as VectorDirection,
    velocityMagnitude: Math.abs(sample.velocity), accelerationMagnitude: Math.abs(sample.acceleration) };
  const options = [correct,
    { ...correct, id: 'vector-1', velocityMagnitude: correct.velocityMagnitude + 1, velocity: (correct.velocity || 1) as VectorDirection },
    { ...correct, id: 'vector-2', accelerationMagnitude: correct.accelerationMagnitude + 1, acceleration: (correct.acceleration || 1) as VectorDirection },
    { ...correct, id: 'vector-3', velocity: (correct.velocity === 0 ? -1 : -correct.velocity) as VectorDirection, velocityMagnitude: correct.velocityMagnitude || 1 }];
  return { ...base, focusIndex, choices: shuffled(options, rng), answerId: correct.id };
}

/** Path length includes the unsampled extremum when velocity reverses between dots. */
export function distanceTraveled(inputs: LinearMotionInputs, duration: number): number {
  if (!Number.isFinite(duration) || duration < 0) throw new RangeError('Duration must be finite and nonnegative.');
  const finish = linearMotionAtTime(inputs, duration).position;
  const turn = turnaroundFor(inputs);
  return turn && turn.time < duration
    ? Math.abs(turn.position - inputs.initialPosition) + Math.abs(finish - turn.position)
    : Math.abs(finish - inputs.initialPosition);
}

export type DeliveryOption = { id: string; displacement: number; distance: number };
export type DeliveryChallenge = MotionGameScenario & { displacement: number; distance: number; choices: DeliveryOption[]; answerId: string };
export function generateDeliveryChallenge(level: number, rng: RandomSource = Math.random): DeliveryChallenge {
  const difficulty = levelOf(level);
  const sign = difficulty >= 1 ? pick([-1, 1], rng) : 1;
  const inputs = { initialPosition: difficulty >= 3 ? pick([-2, 2], rng) : 0, initialVelocity: sign * (difficulty >= 4 ? 2.5 : 2), acceleration: -sign };
  const base = scenario(inputs, level, difficulty >= 2 ? 6 : 4);
  const displacement = base.samples.at(-1)!.position - inputs.initialPosition;
  const distance = distanceTraveled(inputs, base.duration);
  const pairs = [[displacement, distance], [displacement, Math.abs(displacement)], [-displacement || 1, distance], [displacement, distance + 2]];
  const choices = shuffled(pairs.map(([offset, length], index) => ({ id: `delivery-${index}`, displacement: offset, distance: length })), rng);
  return { ...base, displacement, distance, choices, answerId: 'delivery-0' };
}
