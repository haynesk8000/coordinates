import type { PhysicsTopic } from '../components/TopicSwitcher';
import { circularCompletionKey, validChallengeIds, type CircularGameId } from './circularCompletion';

type AccuracyRule = { kind: 'accuracy'; gameId?: string };
type CompletionRule = { kind: 'completion'; field?: string; requiredSteps: readonly number[] };
type ChallengeRule = { kind: 'challenges'; gameId: CircularGameId };
export type ScoredActivity = { id: string; label: string; storageKey: string; rule: AccuracyRule | CompletionRule | ChallengeRule };
export type ActivityScore = ScoredActivity & { percentage: number };
export type TopicScore = { id: PhysicsTopic; activities: ActivityScore[]; percentage: number };
export type ProgressScores = { topics: TopicScore[]; percentage: number };
export type ProgressStorage = Pick<Storage, 'getItem'>;

const steps = (count: number, first = 0) => Array.from({ length: count }, (_, index) => first + index);
const quiz = (topic: PhysicsTopic): ScoredActivity => ({
  id: 'quiz', label: 'Quiz', storageKey: topic === 'coordinate-systems' ? 'coordinate-kinematics-quiz-score' : `physics-motion-lab-${topic}-score`, rule: { kind: 'accuracy' },
});
const walkthrough = (topic: PhysicsTopic): ScoredActivity => ({
  id: 'walkthrough', label: 'Walkthrough', storageKey: `physics-motion-lab-${topic}-walkthrough-v1`, rule: { kind: 'completion', requiredSteps: steps(8) },
});
const game = (topic: PhysicsTopic, id: string, label: string): ScoredActivity => ({
  id, label, storageKey: topic === 'coordinate-systems' ? 'coordinate-funzone-stats-v1' : `physics-motion-lab-${topic}-funzone-v1`, rule: { kind: 'accuracy', gameId: id },
});
const circularGame = (id: CircularGameId, label: string): ScoredActivity => ({
  id, label, storageKey: circularCompletionKey, rule: { kind: 'challenges', gameId: id },
});

/** Explicit inventory keeps retired records out of both the numerator and denominator. */
export const progressActivities: Record<PhysicsTopic, readonly ScoredActivity[]> = {
  'coordinate-systems': [
    { id: 'translation', label: 'Translation walkthrough', storageKey: 'coordinate-explorer-walkthrough-progress-v1', rule: { kind: 'completion', field: 'translation', requiredSteps: steps(10, 1) } },
    { id: 'rotation', label: 'Rotation walkthrough', storageKey: 'coordinate-explorer-walkthrough-progress-v1', rule: { kind: 'completion', field: 'rotation', requiredSteps: steps(10, 11) } },
    quiz('coordinate-systems'),
    game('coordinate-systems', 'plot', 'Target Plotter'),
    game('coordinate-systems', 'shift', 'Shifting Coordinates'),
    game('coordinate-systems', 'rotate', 'Rotation Reactor'),
  ],
  'projectile-motion': [walkthrough('projectile-motion'), quiz('projectile-motion'), game('projectile-motion', 'cannon', 'Cannon Game')],
  'motion-diagrams': [
    walkthrough('motion-diagrams'), quiz('motion-diagrams'),
    game('motion-diagrams', 'oil-strike', 'Oil Strike! — Match the Motion'),
    game('motion-diagrams', 'rocket-rescue', 'Rocket Rescue — Match the Synchronized Graphs'),
    game('motion-diagrams', 'acceleration-celebration', 'Acceleration Celebration — Power the Carnival'),
  ],
  'relative-motion': [
    walkthrough('relative-motion'), quiz('relative-motion'),
    game('relative-motion', 'river-rescue', 'River Rescue'),
    game('relative-motion', 'catch-train', 'Catch That Truck!'),
    game('relative-motion', 'whose-motion', 'Whose Motion Is It?'),
  ],
  'uniform-circular-motion': [
    walkthrough('uniform-circular-motion'), quiz('uniform-circular-motion'),
    circularGame('satellite-orbit', 'Orbital Challenge'),
    circularGame('carnival-wheel', 'Carnival Wheel Commander'),
    circularGame('raceway-curve', 'Raceway Curve Master'),
    circularGame('release-rescue', 'Release to Rescue'),
    circularGame('spin-lab', 'Spin Lab Showdown'),
  ],
};

const object = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
const nonnegative = (value: unknown): number => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0;

export function accuracyPercentage(value: unknown): number {
  const score = object(value);
  const attempts = nonnegative(score?.attempts);
  return attempts > 0 ? Math.min(100, nonnegative(score?.correct) / attempts * 100) : 0;
}

export function activityPercentage(activity: ScoredActivity, saved: unknown): number {
  const rule = activity.rule;
  if (rule.kind === 'accuracy') return accuracyPercentage(rule.gameId ? object(saved)?.[rule.gameId] : saved);
  if (rule.kind === 'challenges') return validChallengeIds(object(saved)?.[rule.gameId]).length * 20;
  const completed = rule.field ? object(saved)?.[rule.field] : saved;
  return Array.isArray(completed) && rule.requiredSteps.every(step => completed.includes(step)) ? 100 : 0;
}

export function readProgressScores(storage: ProgressStorage): ProgressScores {
  const cache = new Map<string, unknown>();
  const read = (key: string): unknown => {
    if (!cache.has(key)) {
      try { cache.set(key, JSON.parse(storage.getItem(key) ?? 'null')); }
      catch { cache.set(key, null); }
    }
    return cache.get(key);
  };
  const topics = (Object.entries(progressActivities) as Array<[PhysicsTopic, readonly ScoredActivity[]]>).map(([id, inventory]) => {
    const activities = inventory.map(activity => ({ ...activity, percentage: activityPercentage(activity, read(activity.storageKey)) }));
    return { id, activities, percentage: activities.reduce((sum, activity) => sum + activity.percentage, 0) / activities.length };
  });
  return { topics, percentage: topics.reduce((sum, topic) => sum + topic.percentage, 0) / topics.length };
}

export const formatPercentage = (value: number): string => `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(value)}%`;
