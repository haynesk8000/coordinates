import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MotionDiagramFunZone } from '../components/funzone/MotionDiagramFunZone';
import { generateChallenge } from '../physics/motionChallengeGames';

vi.mock('../physics/motionChallengeGames', async (importOriginal) => {
  const original = await importOriginal<typeof import('../physics/motionChallengeGames')>();
  return { ...original, generateChallenge: (round: number) => original.generateChallenge(round, 42) };
});

const storageKey = 'physics-motion-lab-motion-diagrams-funzone-v1';
const games = [
  { name: 'Oil Strike!', id: 'oil-strike', progress: 'Oil pipe fill' },
  { name: 'Rocket Rescue', id: 'rocket-rescue', progress: 'Rocket fuel' },
  { name: 'Acceleration Celebration', id: 'acceleration-celebration', progress: 'Carnival power' },
];
const chooseGame = (name: string) => fireEvent.click(within(screen.getByRole('navigation', { name: 'Fun Zone activities' })).getByRole('button', { name: new RegExp(name) }));
const stats = () => JSON.parse(localStorage.getItem(storageKey)!);
const answer = (round: number, correct: boolean) => {
  const challenge = generateChallenge(round);
  const index = correct ? challenge.correctIndex : (challenge.correctIndex + 1) % 4;
  fireEvent.click(screen.getByRole('button', { name: `Answer ${String.fromCharCode(65 + index)}` }));
  fireEvent.click(screen.getByRole('button', { name: 'Check answer' }));
};
const next = () => fireEvent.click(screen.getByRole('button', { name: 'Next question' }));
const expectProgress = (label: string, value: number) => expect(screen.getByRole('progressbar', { name: label })).toHaveAttribute('value', String(value));

beforeEach(() => {
  localStorage.clear();
  // Browser tests cover animation; component tests exercise answers and scoring.
  vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
});
afterEach(() => vi.restoreAllMocks());

describe('replacement Motion Diagrams arcade', () => {
  it('offers exactly the three requested games and removes the former activities', () => {
    render(<MotionDiagramFunZone />);
    const selector = screen.getByRole('navigation', { name: 'Fun Zone activities' });
    expect(within(selector).getAllByRole('button')).toHaveLength(3);
    expect(within(selector).queryByRole('button', { name: /Missing Dot|Graph Match Express|Turnaround Treasure|Vector Repair|Delivery Detour/ })).not.toBeInTheDocument();
    for (const game of games) {
      chooseGame(game.name);
      expect(screen.getByRole('heading', { name: new RegExp(game.name) })).toBeVisible();
      expect(screen.getAllByRole('button', { name: /^Answer [A-D]$/ })).toHaveLength(4);
      expect(screen.getByRole('button', { name: 'Check answer' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Replay motion' })).toBeEnabled();
      expect(screen.getByRole('button', { name: 'Restart game' })).toBeEnabled();
      expectProgress(game.progress, 0);
    }
  });

  it.each(games)('awards $name progress exactly once per question and requires five correct answers to win', (game) => {
    render(<MotionDiagramFunZone />);
    chooseGame(game.name);
    for (let round = 0; round < 5; round += 1) {
      answer(round, true);
      expectProgress(game.progress, (round + 1) * 20);
      expect(stats()[game.id]).toEqual({ correct: round + 1, attempts: round + 1, streak: round + 1 });
      const submit = screen.getByRole('button', { name: 'Check answer' });
      expect(submit).toBeDisabled();
      expect(screen.getAllByRole('button', { name: /^Answer [A-D]$/ }).every((button) => button.hasAttribute('disabled'))).toBe(true);
      fireEvent.click(submit);
      fireEvent.click(screen.getByRole('button', { name: 'Replay motion' }));
      expect(stats()[game.id].attempts).toBe(round + 1);
      expect(document.querySelector('.fun-feedback')).toHaveTextContent(generateChallenge(round).motion.explanation);
      if (round < 4) {
        expect(screen.queryByText(/Victory!/)).not.toBeInTheDocument();
        next();
        expect(document.querySelector('.fun-feedback')).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Check answer' })).toBeDisabled();
      }
    }
    expect(screen.getByText(/Victory!/)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Next question' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Restart game' }));
    expectProgress(game.progress, 0);
    expect(screen.queryByText(/Victory!/)).not.toBeInTheDocument();
    expect(stats()[game.id]).toEqual({ correct: 5, attempts: 5, streak: 5 });
    answer(0, true);
    expectProgress(game.progress, 20);
    expect(stats()[game.id].attempts).toBe(6);
  }, 20000);

  it.each(games)('deducts $name progress on mistakes, clamps at zero, and resets the answer on next question', (game) => {
    render(<MotionDiagramFunZone />);
    chooseGame(game.name);
    answer(0, false);
    expectProgress(game.progress, 0);
    expect(stats()[game.id]).toEqual({ correct: 0, attempts: 1, streak: 0 });
    next();
    answer(1, true);
    expectProgress(game.progress, 20);
    next();
    answer(2, true);
    expectProgress(game.progress, 40);
    next();
    answer(3, false);
    expectProgress(game.progress, 20);
    expect(stats()[game.id]).toEqual({ correct: 2, attempts: 4, streak: 0 });
    next();
    answer(4, false);
    expectProgress(game.progress, 0);
    next();
    answer(5, false);
    expectProgress(game.progress, 0);
    expect(stats()[game.id]).toEqual({ correct: 2, attempts: 6, streak: 0 });
  }, 20000);

  it('preserves each game meter and answered question when switching games', () => {
    render(<MotionDiagramFunZone />);
    answer(0, true);
    chooseGame('Rocket Rescue');
    expectProgress('Rocket fuel', 0);
    answer(0, false);
    chooseGame('Oil Strike!');
    expectProgress('Oil pipe fill', 20);
    expect(screen.getByRole('button', { name: 'Check answer' })).toBeDisabled();
    next();
    answer(1, true);
    expectProgress('Oil pipe fill', 40);
    expect(stats()['oil-strike']).toEqual({ correct: 2, attempts: 2, streak: 2 });
    expect(stats()['rocket-rescue']).toEqual({ correct: 0, attempts: 1, streak: 0 });
  });

  it('retains former records while excluding them from the active arcade totals', () => {
    const retired = { correct: 20, attempts: 30, streak: 1 };
    localStorage.setItem(storageKey, JSON.stringify({ missing: retired, match: retired, spacing: retired, 'oil-strike': { correct: 2, attempts: 3, streak: 1 } }));
    const view = render(<MotionDiagramFunZone />);
    expect(screen.getByLabelText('2 total points from 3 attempts')).toBeVisible();
    expectProgress('Oil pipe fill', 0);
    expect(stats().missing).toEqual(retired);
    expect(stats().match).toEqual(retired);
    view.unmount();
    render(<MotionDiagramFunZone />);
    expect(screen.getByLabelText('2 total points from 3 attempts')).toBeVisible();
    expect(stats().spacing).toEqual(retired);
  });
});
