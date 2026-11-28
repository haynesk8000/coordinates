import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { circularCompletionKey, completeCircularChallenge, readCircularCompletion, validChallengeIds } from '../progress/circularCompletion';
import { readProgressScores } from '../progress/scoring';
import { CircularMotionFunZone } from '../components/funzone/CircularMotionFunZone';

// The game models have separate physics tests; here isolate completion ownership.
vi.mock('../components/funzone/SatelliteOrbitGame', () => ({ SatelliteOrbitGame: ({ onComplete }: { onComplete: (id: number) => void }) => <><h3>Orbital Challenge</h3><button onClick={() => onComplete(0)}>Complete first satellite</button><button onClick={() => { for (let id = 0; id < 5; id++) onComplete(id); }}>Complete all satellites</button></> }));
vi.mock('../components/funzone/CircularWheelRaceGames', () => ({ CarnivalWheelGame: () => <h3>Carnival Wheel Commander</h3>, RacewayCurveGame: () => <h3>Raceway Curve Master</h3> }));
vi.mock('../components/funzone/CircularReleaseSpinGames', () => ({ ReleaseRescueGame: () => <h3>Release to Rescue</h3>, SpinLabGame: () => <h3>Spin Lab Showdown</h3> }));

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
describe('distinct circular challenge completion', () => {
  it('validates persisted challenge IDs and rejects duplicates or invalid IDs', () => {
    expect(validChallengeIds([0, 0, 4, -1, 5, 1.5, '1', null, 2])).toEqual([0, 2, 4]);
    const initial = readCircularCompletion();
    const once = completeCircularChallenge(initial, 'satellite-orbit', 0);
    expect(once['satellite-orbit']).toEqual([0]);
    expect(completeCircularChallenge(once, 'satellite-orbit', 0)).toBe(once);
    expect(completeCircularChallenge(once, 'satellite-orbit', 5)).toBe(once);
    localStorage.setItem(circularCompletionKey, JSON.stringify({ 'satellite-orbit': [0, 0, 2, 99], 'spin-lab': 'invalid' }));
    expect(readCircularCompletion()['satellite-orbit']).toEqual([0, 2]);
    expect(readCircularCompletion()['spin-lab']).toEqual([]);
  });

  it('requires earlier orbital successes while retaining earned legacy IDs', () => {
    const empty = readCircularCompletion();
    expect(completeCircularChallenge(empty, 'satellite-orbit', 4)).toBe(empty);
    expect(completeCircularChallenge(empty, 'satellite-orbit', 1)).toBe(empty);
    // Older versions allowed a non-prefix set. Existing credit is preserved,
    // while all newly earned IDs must satisfy the redesigned sequence.
    localStorage.setItem(circularCompletionKey, JSON.stringify({ 'satellite-orbit': [4] }));
    let current = readCircularCompletion();
    expect(current['satellite-orbit']).toEqual([4]);
    const legacyScore = readProgressScores(localStorage).topics.find(topic => topic.id === 'uniform-circular-motion')!.activities.find(activity => activity.id === 'satellite-orbit')!;
    expect(legacyScore.percentage).toBe(20);
    expect(completeCircularChallenge(current, 'satellite-orbit', 4)).toBe(current);
    expect(completeCircularChallenge(current, 'satellite-orbit', 2)).toBe(current);
    for (let id = 0; id < 4; id++) current = completeCircularChallenge(current, 'satellite-orbit', id);
    expect(current['satellite-orbit']).toEqual([0, 1, 2, 3, 4]);
    localStorage.setItem(circularCompletionKey, JSON.stringify(current));
    const fullScore = readProgressScores(localStorage).topics.find(topic => topic.id === 'uniform-circular-motion')!.activities.find(activity => activity.id === 'satellite-orbit')!;
    expect(fullScore.percentage).toBe(100);
    expect(completeCircularChallenge(current, 'satellite-orbit', 4)).toBe(current);
  });

  it('scores each game in discrete 20% steps with seven equally weighted circular activities', () => {
    for (let count = 0; count <= 5; count++) {
      localStorage.setItem(circularCompletionKey, JSON.stringify({ 'satellite-orbit': Array.from({ length: count }, (_, id) => id) }));
      const scores = readProgressScores(localStorage);
      const circular = scores.topics.find(topic => topic.id === 'uniform-circular-motion')!;
      expect(circular.activities).toHaveLength(7);
      expect(circular.activities.find(activity => activity.id === 'satellite-orbit')!.percentage).toBe(count * 20);
      expect(circular.percentage).toBeCloseTo(count * 20 / 7);
      expect(scores.percentage).toBeCloseTo(count * 20 / 35);
    }
  });

  it('persists once per challenge across duplicate events, game switching, restart and remount', () => {
    const view = render(<CircularMotionFunZone />);
    const first = () => screen.getByRole('button', { name: 'Complete first satellite' });
    const meter = () => screen.getByRole('progressbar', { name: 'Orbital Challenge completion' });
    fireEvent.click(first()); fireEvent.click(first());
    expect(meter()).toHaveValue(1);
    expect(readCircularCompletion()['satellite-orbit']).toEqual([0]);
    const nav = within(screen.getByRole('navigation', { name: 'Fun Zone activities' }));
    fireEvent.click(nav.getByRole('button', { name: /Spin Lab Showdown/ }));
    fireEvent.click(nav.getByRole('button', { name: /Orbital Challenge/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Restart' }));
    fireEvent.click(first());
    expect(meter()).toHaveValue(1);
    view.unmount();
    render(<CircularMotionFunZone />);
    expect(meter()).toHaveValue(1);
    fireEvent.click(screen.getByRole('button', { name: 'Complete all satellites' }));
    expect(meter()).toHaveValue(5);
    expect(readCircularCompletion()['satellite-orbit']).toEqual([0, 1, 2, 3, 4]);
  });
});
