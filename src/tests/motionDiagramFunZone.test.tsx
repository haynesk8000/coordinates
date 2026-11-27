import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MotionDiagramFunZone } from '../components/funzone/MotionDiagramFunZone';
import { generateChallenge, motionAtTime, MOTION_PROFILES } from '../physics/motionChallengeGames';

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

  it('recalculates every Oil Strike option at one-second intervals from 0 through 6 seconds', () => {
    render(<MotionDiagramFunZone />);
    const seenMotions = new Set<string>();
    for (let round = 0; round < MOTION_PROFILES.length; round += 1) {
      const challenge = generateChallenge(round);
      seenMotions.add(challenge.motion.id);
      const choices = screen.getAllByRole('button', { name: /^Answer [A-D]$/ });
      const signatures: string[] = [];
      for (const [optionIndex, choice] of choices.entries()) {
        const svg = choice.querySelector('svg')!;
        expect(svg).toHaveAttribute('aria-label', expect.stringContaining('0 to 6 seconds'));
        const dots = Array.from(svg.querySelectorAll('circle'));
        expect(dots).toHaveLength(7);
        expect(dots.map((dot) => dot.parentElement!.querySelector('text')!.textContent)).toEqual(['0', '1', '2', '3', '4', '5', '6']);
        // Calibrate using the visible position-axis labels, independent of SVG layout constants.
        const ticks = Array.from(svg.querySelectorAll('text')).flatMap((text) => {
          const match = text.textContent?.match(/^(-?[\d.]+) m$/);
          return match ? [{ position: Number(match[1]), x: Number(text.getAttribute('x')) }] : [];
        });
        expect(ticks.length).toBeGreaterThanOrEqual(2);
        const pixelsPerMeter = (ticks.at(-1)!.x - ticks[0].x) / (ticks.at(-1)!.position - ticks[0].position);
        const signature: Array<[number, number]> = [];
        for (const [time, dot] of dots.entries()) {
          const state = motionAtTime(challenge.options[optionIndex], time);
          const expectedX = ticks[0].x + (state.position - ticks[0].position) * pixelsPerMeter;
          expect(Number(dot.getAttribute('cx'))).toBeCloseTo(expectedX, 5);
          const arrow = dot.parentElement!.querySelector('line[marker-end]');
          const direction = arrow ? Math.sign(Number(arrow.getAttribute('x2')) - Number(arrow.getAttribute('x1'))) : 0;
          expect(direction).toBe(Math.sign(state.velocity));
          signature.push([Number(dot.getAttribute('cx')), direction]);
        }
        signatures.push(JSON.stringify(signature));
      }
      expect(new Set(signatures).size).toBe(4);
      expect(challenge.options.filter((option) => option.id === challenge.motion.id)).toHaveLength(1);
      expect(challenge.options[challenge.correctIndex].id).toBe(challenge.motion.id);
      if (round < MOTION_PROFILES.length - 1) {
        answer(round, false);
        next();
      }
    }
    expect(seenMotions.size).toBe(MOTION_PROFILES.length);
  }, 20000);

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
