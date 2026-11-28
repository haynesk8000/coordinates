import { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CarnivalWheelGame, RacewayCurveGame } from '../components/funzone/CircularWheelRaceGames';
import { racewayAttempt, racewayChallenges, racewayPosition, racewaySpeedRange, wheelChallenges, wheelMeasurements, wheelSolution, wheelSuccess } from '../physics/circularWheelRaceGames';

describe('wheel and raceway physics', () => {
  it('provides achievable wheel settings for every progressive specification', () => {
    for (const challenge of wheelChallenges) {
      const solution = wheelSolution(challenge);
      expect(solution.radius).toBeGreaterThanOrEqual(2);
      expect(solution.radius).toBeLessThanOrEqual(12);
      expect(solution.omega).toBeGreaterThanOrEqual(.1);
      expect(solution.omega).toBeLessThanOrEqual(2.5);
      expect(wheelSuccess(challenge, solution)).toBe(true);
      expect(wheelSuccess(challenge, { ...solution, omega: solution.omega * 1.2 })).toBe(false);
      expect(wheelSuccess(challenge, { ...solution, omega: NaN })).toBe(false);
    }
    const measured = wheelMeasurements({ radius: 4, omega: Math.PI / 2 }, 8);
    expect(measured.period).toBe(4);
    expect(measured.revolutions).toBe(2);
    expect(measured.speed).toBe(2 * Math.PI);
    expect(measured.rpm).toBeCloseTo(15);
  });

  it('gives every track a nonempty safe interval inside the controls and distinguishes slow from unsafe speeds', () => {
    for (const challenge of racewayChallenges) {
      const range = racewaySpeedRange(challenge);
      expect(range.min).toBeLessThan(range.max);
      expect(range.min).toBeGreaterThan(1);
      expect(range.max).toBeLessThan(30);
      expect(racewayAttempt(challenge, (range.min + range.max) / 2).success).toBe(true);
      expect(racewayAttempt(challenge, range.min).success).toBe(true);
      expect(racewayAttempt(challenge, range.max).success).toBe(true);
      expect(racewayAttempt(challenge, range.min / 2)).toMatchObject({ safe: true, success: false });
      expect(racewayAttempt(challenge, range.max * 1.1)).toMatchObject({ safe: false, success: false });
    }
  });

  it('shows tangent velocity and inward acceleration on track, then constant tangent motion without an outward force after grip loss', () => {
    const challenge = racewayChallenges[0];
    const safe = racewayPosition(challenge, 16, 3);
    expect(Math.hypot(safe.x, safe.y)).toBeCloseTo(challenge.radius);
    expect(safe.x * safe.vx + safe.y * safe.vy).toBeCloseTo(0);
    expect(safe.x * safe.ax + safe.y * safe.ay).toBeLessThan(0);
    const start = racewayPosition(challenge, 25, 0);
    const later = racewayPosition(challenge, 25, 2);
    expect(later.x).toBe(start.x);
    expect(later.y - start.y).toBe(50);
    expect(later).toMatchObject({ vx: 0, vy: 25, ax: 0, ay: 0 });
  });
});

const playToEnd = async () => { await act(async () => { await vi.advanceTimersByTimeAsync(4700); }); };

describe('wheel and raceway completion', () => {
  afterEach(() => vi.useRealTimers());

  it('measures wheel motion, keeps car groups upright, and awards all five challenges once after playback', async () => {
    vi.useFakeTimers();
    const award = vi.fn();
    function Game() { const [completed, setCompleted] = useState<number[]>([]); return <CarnivalWheelGame completed={completed} onComplete={round => { award(round); setCompleted(previous => [...previous, round]); }} />; }
    render(<Game />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    for (const [index, challenge] of wheelChallenges.entries()) {
      const solution = wheelSolution(challenge);
      if (challenge.control === 'both') fireEvent.change(screen.getByLabelText('Wheel radius', { exact: true }), { target: { value: solution.radius } });
      fireEvent.change(screen.getByLabelText(challenge.control === 'rpm' ? 'Wheel rotation rate' : 'Wheel angular speed', { exact: true }), { target: { value: challenge.control === 'rpm' ? 8 : solution.omega } });
      fireEvent.click(screen.getByRole('button', { name: 'Run' }));
      expect(award).toHaveBeenCalledTimes(index);
      await playToEnd();
      expect(award).toHaveBeenLastCalledWith(index);
      expect(award).toHaveBeenCalledTimes(index + 1);
      expect(screen.getByTestId('wheel-car-0').getAttribute('transform')).not.toContain('rotate');
      expect(screen.getByText('Ride specification met!')).toBeVisible();
      fireEvent.click(screen.getByRole('button', { name: 'Replay' }));
      await playToEnd();
      expect(award).toHaveBeenCalledTimes(index + 1);
      if (index < 4) fireEvent.click(screen.getByRole('button', { name: 'Next Challenge' }));
    }
    expect(screen.getByText(/whole carnival is celebrating/i)).toBeVisible();
  });

  it('does not score unsafe/slow race attempts or replay; resumes the first incomplete track', async () => {
    vi.useFakeTimers();
    const award = vi.fn();
    render(<RacewayCurveGame completed={[0, 1]} onComplete={award} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(screen.getByText(/Track 3 of 5/)).toBeVisible();
    const control = screen.getByLabelText('Raceway car speed numerical input');
    fireEvent.change(control, { target: { value: 30 } });
    fireEvent.click(screen.getByRole('button', { name: 'Race' }));
    await playToEnd();
    expect(screen.getByRole('status')).toHaveTextContent('Not enough grip');
    expect(award).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    fireEvent.change(control, { target: { value: 1 } });
    fireEvent.click(screen.getByRole('button', { name: 'Race' }));
    await playToEnd();
    expect(screen.getByRole('status')).toHaveTextContent('too slow');
    expect(award).not.toHaveBeenCalled();
    const range = racewaySpeedRange(racewayChallenges[2]);
    fireEvent.change(control, { target: { value: (range.min + range.max) / 2 } });
    fireEvent.click(screen.getByRole('button', { name: 'Race' }));
    await playToEnd();
    expect(award).toHaveBeenCalledExactlyOnceWith(2);
    fireEvent.click(screen.getByRole('button', { name: 'Replay' }));
    await playToEnd();
    expect(award).toHaveBeenCalledTimes(1);
  });

  it('awards five distinct track badges and celebrates a complete championship', async () => {
    vi.useFakeTimers();
    const award = vi.fn();
    function Game() { const [completed, setCompleted] = useState<number[]>([]); return <RacewayCurveGame completed={completed} onComplete={round => { award(round); setCompleted(previous => [...previous, round]); }} />; }
    render(<Game />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    for (const [index, challenge] of racewayChallenges.entries()) {
      const range = racewaySpeedRange(challenge);
      fireEvent.change(screen.getByLabelText('Raceway car speed numerical input'), { target: { value: (range.min + range.max) / 2 } });
      fireEvent.click(screen.getByRole('button', { name: 'Race' }));
      await playToEnd();
      expect(award).toHaveBeenCalledTimes(index + 1);
      expect(award).toHaveBeenLastCalledWith(index);
      if (index < 4) fireEvent.click(screen.getByRole('button', { name: 'Next Challenge' }));
    }
    expect(screen.getByText(/Five track badges!/)).toBeVisible();
  });

  it('pauses a hidden race and continues its clock when made active again', async () => {
    vi.useFakeTimers();
    const award = vi.fn();
    const range = racewaySpeedRange(racewayChallenges[0]);
    const { rerender } = render(<RacewayCurveGame completed={[]} onComplete={award} active />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    fireEvent.change(screen.getByLabelText('Raceway car speed numerical input'), { target: { value: (range.min + range.max) / 2 } });
    fireEvent.click(screen.getByRole('button', { name: 'Race' }));
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    rerender(<RacewayCurveGame completed={[]} onComplete={award} active={false} />);
    const paused = screen.getByRole('timer').textContent;
    await playToEnd();
    expect(screen.getByRole('timer')).toHaveTextContent(paused!);
    expect(award).not.toHaveBeenCalled();
    rerender(<RacewayCurveGame completed={[]} onComplete={award} active />);
    await playToEnd();
    expect(award).toHaveBeenCalledExactlyOnceWith(0);
  });
});
