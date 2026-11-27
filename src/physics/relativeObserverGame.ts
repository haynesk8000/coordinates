export type MotionObserver = 'road' | 'bus' | 'passenger';
export type ObserverChallenge = {
  busVelocity: number;
  walkingVelocity: number;
  target: MotionObserver;
  observer: MotionObserver;
  description: string;
};

export const observerChallenges: readonly ObserverChallenge[] = [
  { busVelocity: 8, walkingVelocity: 2, target: 'passenger', observer: 'road', description: 'The passenger walks toward the front of a rightward-moving bus.' },
  { busVelocity: 8, walkingVelocity: -3, target: 'passenger', observer: 'road', description: 'The passenger walks toward the rear while the bus moves right.' },
  { busVelocity: 8, walkingVelocity: 0, target: 'road', observer: 'bus', description: 'The passenger stands still inside the bus. Watch the roadside observer from the bus.' },
  { busVelocity: 8, walkingVelocity: -8, target: 'bus', observer: 'passenger', description: 'The passenger walks left fast enough to remain stationary relative to the road.' },
  { busVelocity: -6, walkingVelocity: 3, target: 'bus', observer: 'passenger', description: 'The bus travels left and the passenger walks right inside it. Compare the two moving observers.' },
];

export const observerNames: Record<MotionObserver, string> = { road: 'roadside observer', bus: 'bus', passenger: 'passenger' };
export const observerSymbols: Record<MotionObserver, string> = { road: 'R', bus: 'B', passenger: 'P' };

export function roadVelocity(challenge: ObserverChallenge, object: MotionObserver): number {
  return object === 'road' ? 0 : object === 'bus' ? challenge.busVelocity : challenge.busVelocity + challenge.walkingVelocity;
}

export function observedVelocity(challenge: ObserverChallenge, object: MotionObserver, frame: MotionObserver): number {
  return roadVelocity(challenge, object) - roadVelocity(challenge, frame);
}

/** Translate both the position origin and velocity; the selected observer remains at x = 0. */
export function observedPosition(challenge: ObserverChallenge, object: MotionObserver, frame: MotionObserver, seconds: number): number {
  const initial = { road: -28, bus: 0, passenger: 0 };
  return initial[object] - initial[frame] + observedVelocity(challenge, object, frame) * seconds;
}

export function velocityAnswer(value: number): string {
  return `${value > 0 ? '+' : ''}${value} m/s — ${value > 0 ? 'right' : value < 0 ? 'left' : 'stationary'}`;
}

function shuffled<T>(values: T[], random: () => number): T[] {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

/** Shuffle answer slots independently of the graduated scenario sequence. */
export function observerAnswerPositions(random: () => number = Math.random): number[] {
  const positions = shuffled([0, 1, 2, 3], random);
  return [...positions, Math.floor(random() * 4)];
}

export function observerChoices(answer: number, position: number, random: () => number = Math.random): number[] {
  const alternatives = shuffled([answer + 2, answer - 3, answer + 5], random);
  alternatives.splice(position, 0, answer);
  return alternatives;
}
