export const circularCompletionKey = 'physics-motion-lab-uniform-circular-motion-challenges-v1';
export const orbitalPlanetKey = 'physics-motion-lab-orbital-challenge-planet-v1';
export const circularGameIds = ['satellite-orbit', 'carnival-wheel', 'raceway-curve', 'release-rescue', 'spin-lab'] as const;
export type CircularGameId = typeof circularGameIds[number];
export type CircularCompletion = Record<CircularGameId, number[]>;

export function validChallengeIds(value: unknown): number[] {
  return Array.isArray(value)
    ? [...new Set(value.filter((id): id is number => typeof id === 'number' && Number.isInteger(id) && id >= 0 && id < 5))].sort((a, b) => a - b)
    : [];
}

export function readCircularCompletion(): CircularCompletion {
  let saved: Record<string, unknown> = {};
  try {
    const value: unknown = JSON.parse(localStorage.getItem(circularCompletionKey) ?? '{}');
    if (value && typeof value === 'object' && !Array.isArray(value)) saved = value as Record<string, unknown>;
  } catch { /* Start with empty progress when the browser record is unavailable. */ }
  return Object.fromEntries(circularGameIds.map((id) => [id, validChallengeIds(saved[id])])) as CircularCompletion;
}

/** Duplicate success events, Replay and remounts cannot award a second completion. */
export function completeCircularChallenge(current: CircularCompletion, game: CircularGameId, challenge: number): CircularCompletion {
  if (validChallengeIds([challenge]).length === 0 || current[game].includes(challenge)) return current;
  if (game === 'satellite-orbit' && Array.from({ length: challenge }, (_, id) => id).some((id) => !current[game].includes(id))) return current;
  return { ...current, [game]: [...current[game], challenge].sort((a, b) => a - b) };
}
