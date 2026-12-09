import { act, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { ProgressDashboard } from '../components/ProgressDashboard';
import { accuracyPercentage, activityPercentage, formatPercentage, progressActivities, readProgressScores } from '../progress/scoring';
import { PROGRESS_UPDATED_EVENT } from '../progress/storage';

const save = (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value));
const topicScore = (id: string) => readProgressScores(localStorage).topics.find(topic => topic.id === id)!;

describe('equal-weight progress scoring', () => {
  beforeEach(() => localStorage.clear());

  it('inventories every current activity separately and gives unstarted activities zero', () => {
    const scores = readProgressScores(localStorage);
    expect(scores.topics.map(topic => topic.activities.length)).toEqual([6, 3, 5, 5, 3]);
    expect(scores.topics.every(topic => topic.percentage === 0 && topic.activities.every(activity => activity.percentage === 0))).toBe(true);
    expect(scores.percentage).toBe(0);
    expect(progressActivities['relative-motion'].map(activity => activity.id)).toEqual(['walkthrough', 'quiz', 'river-rescue', 'catch-train', 'whose-motion']);
    expect(progressActivities['relative-motion'].find(activity => activity.id === 'catch-train')?.label).toBe('Catch That Truck!');
  });

  it('uses completion only after every required walkthrough step, rejecting duplicate and invalid step shortcuts', () => {
    const translation = progressActivities['coordinate-systems'][0];
    const rotation = progressActivities['coordinate-systems'][1];
    expect(activityPercentage(translation, { translation: [1, 2, 3] })).toBe(0);
    expect(activityPercentage(translation, { translation: Array(10).fill(1) })).toBe(0);
    expect(activityPercentage(translation, { translation: Array.from({ length: 10 }, (_, i) => i) })).toBe(0);
    expect(activityPercentage(translation, { translation: Array.from({ length: 10 }, (_, i) => i + 1) })).toBe(100);
    expect(activityPercentage(rotation, { rotation: Array.from({ length: 10 }, (_, i) => i + 11) })).toBe(100);
    const walkthrough = progressActivities['projectile-motion'][0];
    expect(activityPercentage(walkthrough, [0, 1, 2, 3, 4, 5, 6])).toBe(0);
    expect(activityPercentage(walkthrough, [0, 1, 2, 3, 4, 5, 6, 7])).toBe(100);
  });

  it('normalizes quiz/game accuracy without intermediate rounding and weights activities equally regardless of attempts', () => {
    save('physics-motion-lab-projectile-motion-score', { correct: 1, attempts: 3 });
    save('physics-motion-lab-projectile-motion-funzone-v1', { cannon: { correct: 100, attempts: 100 } });
    const projectile = topicScore('projectile-motion');
    expect(projectile.activities.find(activity => activity.id === 'quiz')?.percentage).toBeCloseTo(100 / 3, 12);
    expect(projectile.percentage).toBeCloseTo((100 / 3 + 100) / 3, 12);
    expect(readProgressScores(localStorage).percentage).toBeCloseTo(((100 / 3 + 100) / 3) / 5, 12);
    expect(formatPercentage(projectile.percentage)).toBe('44.4%');
  });

  it('gives each topic twenty percent despite different activity counts', () => {
    for (const activity of progressActivities['projectile-motion']) {
      save(activity.storageKey, activity.rule.kind === 'completion' ? [0, 1, 2, 3, 4, 5, 6, 7] : activity.rule.gameId ? { [activity.rule.gameId]: { correct: 1, attempts: 1 } } : { correct: 1, attempts: 1 });
    }
    expect(topicScore('projectile-motion').percentage).toBe(100);
    expect(readProgressScores(localStorage).percentage).toBe(20);
  });

  it('reaches 100% only when every inventoried activity has a perfect score', () => {
    for (const activities of Object.values(progressActivities)) for (const activity of activities) {
      const previous = JSON.parse(localStorage.getItem(activity.storageKey) ?? '{}');
      if (activity.rule.kind === 'completion') {
        save(activity.storageKey, activity.rule.field ? { ...previous, [activity.rule.field]: activity.rule.requiredSteps } : activity.rule.requiredSteps);
      } else if (activity.rule.kind === 'challenges') {
        save(activity.storageKey, { ...previous, [activity.rule.gameId]: [0, 1, 2, 3, 4] });
      } else {
        const score = { correct: 1, attempts: 1 };
        save(activity.storageKey, activity.rule.gameId ? { ...previous, [activity.rule.gameId]: score } : score);
      }
    }
    const scores = readProgressScores(localStorage);
    expect(scores.topics.every(topic => topic.percentage === 100)).toBe(true);
    expect(scores.percentage).toBe(100);
  });

  it('excludes removed and unknown games while preserving their saved records', () => {
    const key = 'physics-motion-lab-relative-motion-funzone-v1';
    const retired = { correct: 100, attempts: 100 };
    save(key, { 'sky-delivery': retired, 'space-docking': retired, combine: retired, notation: retired, 'catch-train': { correct: 3, attempts: 4 } });
    expect(topicScore('relative-motion').percentage).toBe(15);
    expect(JSON.parse(localStorage.getItem(key)!)['sky-delivery']).toEqual(retired);
    save('physics-motion-lab-motion-diagrams-funzone-v1', { spacing: retired, graph: retired });
    expect(topicScore('motion-diagrams').percentage).toBe(0);
    save('physics-motion-lab-projectile-motion-funzone-v1', { range: retired, detective: retired });
    expect(topicScore('projectile-motion').percentage).toBe(0);
  });

  it('excludes retired circular games and equally weights all current activities', () => {
    const key = 'physics-motion-lab-uniform-circular-motion-funzone-v1';
    const retired = { period: { correct: 20, attempts: 20 }, radial: { correct: 15, attempts: 15 } };
    save(key, retired);
    const completionKey = 'physics-motion-lab-uniform-circular-motion-challenges-v1';
    const retiredCompletions = Object.fromEntries(['carnival-wheel', 'raceway-curve', 'release-rescue', 'spin-lab'].map(id => [id, [0, 1, 2, 3, 4]]));
    save(completionKey, retiredCompletions);
    expect(topicScore('uniform-circular-motion').activities.map(activity => activity.id)).toEqual(['walkthrough', 'quiz', 'satellite-orbit']);
    expect(topicScore('uniform-circular-motion').activities).toHaveLength(3);
    expect(topicScore('uniform-circular-motion').percentage).toBe(0);
    expect(readProgressScores(localStorage).percentage).toBe(0);
    save('physics-motion-lab-uniform-circular-motion-walkthrough-v1', [0, 1, 2, 3, 4, 5, 6, 7]);
    expect(topicScore('uniform-circular-motion').percentage).toBeCloseTo(100 / 3);
    expect(readProgressScores(localStorage).percentage).toBeCloseTo(100 / 15);
    expect(JSON.parse(localStorage.getItem(key)!)).toEqual(retired);
    expect(JSON.parse(localStorage.getItem(completionKey)!)).toEqual(retiredCompletions);
  });

  it('handles malformed or unavailable browser records and bounds percentages', () => {
    localStorage.setItem('coordinate-kinematics-quiz-score', '{');
    expect(readProgressScores(localStorage).percentage).toBe(0);
    expect(readProgressScores({ getItem: () => { throw new Error('unavailable'); } }).percentage).toBe(0);
    for (const saved of [null, [], {}, { correct: -1, attempts: 2 }, { correct: 2, attempts: 0 }, { correct: '2', attempts: 3 }, { correct: Infinity, attempts: 1 }]) expect(accuracyPercentage(saved)).toBe(0);
    expect(accuracyPercentage({ correct: 7, attempts: 3 })).toBe(100);
  });
});

describe('progress dashboard', () => {
  beforeEach(() => localStorage.clear());

  it('displays the user and every activity and refreshes when progress is written', () => {
    render(<ProgressDashboard userName="Ada Student" />);
    expect(screen.getByText('Ada Student')).toBeVisible();
    expect(screen.getByLabelText('Overall score')).toHaveTextContent('0%');
    const relative = document.querySelector('[data-topic="relative-motion"]') as HTMLElement;
    expect(within(relative).getByLabelText('Catch That Truck! score')).toHaveTextContent('0%');
    expect(within(relative).queryByText('Sky Delivery')).not.toBeInTheDocument();
    expect(document.querySelectorAll('[data-activity]')).toHaveLength(22);
    act(() => {
      save('physics-motion-lab-relative-motion-funzone-v1', { 'catch-train': { correct: 1, attempts: 1 } });
      window.dispatchEvent(new Event(PROGRESS_UPDATED_EVENT));
    });
    expect(within(relative).getByLabelText('Catch That Truck! score')).toHaveTextContent('100%');
    expect(within(relative).getByLabelText('Relative Motion score')).toHaveTextContent('20%');
    expect(screen.getByLabelText('Overall score')).toHaveTextContent('4%');
  });
});
