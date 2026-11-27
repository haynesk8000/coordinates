/** Shared, continuous one-dimensional motions for all three matching games. */
export interface MotionStage {
  duration: number;
  acceleration: number;
}

export interface MotionProfile {
  id: string;
  label: string;
  explanation: string;
  duration: number;
  initialVelocity: number;
  stages: MotionStage[];
}

export interface MotionState {
  time: number;
  position: number;
  velocity: number;
  acceleration: number;
}

export interface MovingObject {
  id: string;
  name: string;
  emoji: string;
}

export const MOVING_OBJECTS: MovingObject[] = [
  { id: 'car', name: 'car', emoji: '🚗' },
  { id: 'bicycle', name: 'bicycle', emoji: '🚲' },
  { id: 'rocket', name: 'rocket', emoji: '🚀' },
  { id: 'skateboard', name: 'skateboard', emoji: '🛹' },
  { id: 'train', name: 'train', emoji: '🚂' },
  { id: 'airplane', name: 'airplane', emoji: '✈️' },
  { id: 'boat', name: 'boat', emoji: '🚤' },
  { id: 'robot', name: 'robot', emoji: '🤖' },
  { id: 'ball', name: 'ball', emoji: '⚽' },
  { id: 'spaceship', name: 'spaceship', emoji: '🛸' },
];

export const MOTION_PROFILES: MotionProfile[] = [
  {
    id: 'constant', label: 'Constant velocity', duration: 6, initialVelocity: 2,
    stages: [{ duration: 6, acceleration: 0 }],
    explanation: 'The object travels right at constant speed: equal-time dots have equal gaps, position rises in a straight line, velocity is positive and flat, and acceleration is zero.',
  },
  {
    id: 'speeding', label: 'Speeding up', duration: 6, initialVelocity: 1,
    stages: [{ duration: 6, acceleration: 0.5 }],
    explanation: 'The object speeds up rightward: dot gaps grow, position gets steeper, positive velocity increases, and acceleration is positive.',
  },
  {
    id: 'slowing', label: 'Slowing down', duration: 6, initialVelocity: 3,
    stages: [{ duration: 6, acceleration: -0.25 }],
    explanation: 'The object continues right but slows: dot gaps shrink, position still rises with a gentler slope, and positive velocity decreases under negative acceleration.',
  },
  {
    id: 'stopping', label: 'Slowing to a stop', duration: 6, initialVelocity: 3,
    stages: [{ duration: 3, acceleration: -1 }, { duration: 3, acceleration: 0 }],
    explanation: 'The object slows rightward to rest at 3 s, then stays still. Dots collect at its final position, position becomes flat, and velocity and acceleration are then zero.',
  },
  {
    id: 'reversing', label: 'Reversing direction', duration: 6, initialVelocity: 2,
    stages: [{ duration: 6, acceleration: -1 }],
    explanation: 'Negative acceleration first slows rightward motion, then speeds up leftward motion after the turnaround at 2 s. Position reaches a maximum as velocity crosses zero; numbered dots reverse direction.',
  },
  {
    id: 'speed-cruise', label: 'Speed up then cruise', duration: 6, initialVelocity: 1,
    stages: [{ duration: 2, acceleration: 1 }, { duration: 4, acceleration: 0 }],
    explanation: 'The object first speeds up rightward and then cruises. Dot gaps grow then become equal, velocity rises then becomes flat, and positive acceleration switches to zero at 2 s.',
  },
  {
    id: 'cruise-brake', label: 'Cruise, brake, stop', duration: 6, initialVelocity: 2,
    stages: [{ duration: 2, acceleration: 0 }, { duration: 2, acceleration: -1 }, { duration: 2, acceleration: 0 }],
    explanation: 'The object cruises rightward, brakes from 2 to 4 s, and then rests. Dot gaps are equal, shrink, then vanish; acceleration is zero, negative, then zero while velocity stays continuous.',
  },
  {
    id: 'reverse-return', label: 'Turn left then return right', duration: 6, initialVelocity: 1.5,
    stages: [{ duration: 3, acceleration: -1 }, { duration: 3, acceleration: 1 }],
    explanation: 'The object starts right, reverses left at 1.5 s, then reverses right at 4.5 s. Negative acceleration initially slows it then speeds it leftward; positive acceleration later slows leftward motion then speeds it rightward.',
  },
];

/** Acceleration may change by a finite step; position and velocity never jump. */
export function motionAtTime(profile: MotionProfile, time: number): MotionState {
  const boundedTime = Math.max(0, Math.min(profile.duration, time));
  let remaining = boundedTime;
  let position = 0;
  let velocity = profile.initialVelocity;
  for (let index = 0; index < profile.stages.length; index += 1) {
    const stage = profile.stages[index];
    const elapsed = Math.min(stage.duration, remaining);
    position += velocity * elapsed + 0.5 * stage.acceleration * elapsed * elapsed;
    velocity += stage.acceleration * elapsed;
    remaining -= elapsed;
    if (remaining <= 1e-10) {
      const acceleration = elapsed >= stage.duration - 1e-10 && index < profile.stages.length - 1
        ? profile.stages[index + 1].acceleration : stage.acceleration;
      return { time: boundedTime, position, velocity, acceleration };
    }
  }
  return { time: boundedTime, position, velocity, acceleration: profile.stages.at(-1)?.acceleration ?? 0 };
}

/** Facing follows velocity; at rest, recover the last direction without frame history. */
export function motionFacingAtTime(profile: MotionProfile, time: number): 1 | -1 {
  const state = motionAtTime(profile, time);
  if (state.velocity !== 0) return state.velocity > 0 ? 1 : -1;

  let facing: 1 | -1 = profile.initialVelocity < 0 ? -1 : 1;
  let velocity = profile.initialVelocity;
  let remaining = state.time;
  for (const stage of profile.stages) {
    const elapsed = Math.min(stage.duration, remaining);
    if (elapsed > 0) {
      velocity += stage.acceleration * elapsed;
      if (velocity !== 0) facing = velocity > 0 ? 1 : -1;
      // Immediately before a zero-velocity endpoint, motion opposes acceleration.
      else if (stage.acceleration !== 0) facing = stage.acceleration > 0 ? -1 : 1;
    }
    remaining -= elapsed;
    if (remaining <= 1e-10) break;
  }
  return facing;
}

/** Dense samples explicitly include every stage boundary and every turnaround. */
export function sampleMotion(profile: MotionProfile, step = 0.05): MotionState[] {
  if (!Number.isFinite(step) || step <= 0) throw new RangeError('Sample step must be positive and finite.');
  const times = new Set<number>([0, profile.duration]);
  const count = Math.ceil(profile.duration / step);
  for (let index = 1; index < count; index += 1) times.add(Math.min(profile.duration, index * step));
  let time = 0;
  let velocity = profile.initialVelocity;
  for (const stage of profile.stages) {
    const turnaround = -velocity / stage.acceleration;
    if (Number.isFinite(turnaround) && turnaround > 0 && turnaround < stage.duration) times.add(time + turnaround);
    time += stage.duration;
    times.add(time);
    velocity += stage.acceleration * stage.duration;
  }
  return [...times].sort((a, b) => a - b).map((timePoint) => motionAtTime(profile, timePoint));
}

export function equalTimeSamples(profile: MotionProfile, intervals = 8): MotionState[] {
  if (!Number.isInteger(intervals) || intervals < 1) throw new RangeError('Intervals must be a positive integer.');
  return Array.from({ length: intervals + 1 }, (_, index) => motionAtTime(profile, profile.duration * index / intervals));
}

function randomFromSeed(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

/** Each session cycles every motion/object; every four rounds balance answer slots. */
export function generateChallenge(round: number, seed = 1): {
  motion: MotionProfile;
  options: MotionProfile[];
  correctIndex: number;
  object: MovingObject;
} {
  const question = Math.max(0, Math.floor(round));
  const random = randomFromSeed(seed);
  const profiles = shuffled(MOTION_PROFILES, random);
  const objects = shuffled(MOVING_OBJECTS, random);
  const slots = shuffled([0, 1, 2, 3], random);
  const motion = profiles[question % profiles.length];
  const correctIndex = slots[question % slots.length];
  const distractors = shuffled(profiles.filter((profile) => profile.id !== motion.id), randomFromSeed(seed + question * 104729 + 7919)).slice(0, 3);
  const options = [...distractors];
  options.splice(correctIndex, 0, motion);
  return { motion, options, correctIndex, object: objects[question % objects.length] };
}
