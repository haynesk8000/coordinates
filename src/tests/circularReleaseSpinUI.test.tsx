import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ReleaseRescueGame, SpinLabGame } from '../components/funzone/CircularReleaseSpinGames';
import { releaseChallenges, spinChallenges } from '../physics/circularReleaseSpinGames';

const playback = vi.hoisted(() => ({ finish: () => {}, active: true, durationMs: 0 }));
vi.mock('../components/funzone/CircularGameShared', () => ({
  useCircularPlayback: (options: { onFinish: () => void; active: boolean; durationMs: number }) => { playback.finish = options.onFinish; playback.active = options.active; playback.durationMs = options.durationMs; return 0; },
}));
beforeEach(() => { playback.finish = () => {}; });
describe('release and spin challenge accounting', () => {
  it('awards each of five release challenges only after successful playback and never for Replay', () => {
    const onComplete = vi.fn();
    render(<ReleaseRescueGame completed={[]} onComplete={onComplete} active={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(playback.active).toBe(false);
    for (let round = 0; round < 5; round += 1) {
      fireEvent.change(screen.getByRole('spinbutton', { name: 'Release angle (degrees)' }), { target: { value: Math.round(releaseChallenges[round].solutionAngle * 180 / Math.PI) } });
      fireEvent.click(screen.getByRole('button', { name: 'Run' }));
      expect(onComplete).toHaveBeenCalledTimes(round);
      act(() => playback.finish());
      expect(onComplete).toHaveBeenLastCalledWith(round);
      fireEvent.click(screen.getByRole('button', { name: 'Replay' }));
      act(() => playback.finish());
      expect(onComplete).toHaveBeenCalledTimes(round + 1);
      if (round < 4) fireEvent.click(screen.getByRole('button', { name: 'Next Challenge' }));
    }
  });
  it('plays manual release at half physical speed without changing playback timing on release', () => {
    const onComplete = vi.fn();
    render(<ReleaseRescueGame completed={[]} onComplete={onComplete} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Manual release with slow-motion playback (optional)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Run' }));
    const simulatedDuration = 2 * Math.PI / releaseChallenges[0].angularSpeed + releaseChallenges[0].flightTime;
    expect(playback.durationMs).toBeCloseTo(simulatedDuration * 2000);
    expect(screen.getByText(/Manual playback runs at 0.5× physical speed/)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Release Capsule' }));
    expect(playback.durationMs).toBeCloseTo(simulatedDuration * 2000);
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('requires a prediction, reveals measurements after playback, and deduplicates Spin attempts', () => {
    const onComplete = vi.fn();
    render(<SpinLabGame completed={[]} onComplete={onComplete} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(screen.getByRole('button', { name: 'Spin' })).toBeDisabled();
    for (let round = 0; round < 5; round += 1) {
      const challenge = spinChallenges[round];
      if (challenge.adjustable.includes('radiusA')) fireEvent.change(screen.getByRole('spinbutton', { name: 'Robot A radius (m)' }), { target: { value: challenge.solution.radiusA } });
      if (challenge.adjustable.includes('omegaA')) fireEvent.change(screen.getByRole('spinbutton', { name: 'Robot A angular speed (rad/s)' }), { target: { value: challenge.solution.omegaA } });
      fireEvent.change(screen.getByRole('textbox', { name: 'Your prediction' }), { target: { value: 'The requested relationship should hold.' } });
      fireEvent.click(screen.getByRole('button', { name: 'Spin' }));
      expect(onComplete).toHaveBeenCalledTimes(round);
      act(() => playback.finish());
      expect(onComplete).toHaveBeenLastCalledWith(round);
      expect(screen.getByRole('status')).toHaveTextContent('Comparison achieved');
      fireEvent.click(screen.getByRole('button', { name: 'Replay' }));
      act(() => playback.finish());
      expect(onComplete).toHaveBeenCalledTimes(round + 1);
      if (round < 4) fireEvent.click(screen.getByRole('button', { name: 'Next Challenge' }));
    }
  });
  it('resumes at the first unfinished challenge and keeps a completed win visible', () => {
    render(<SpinLabGame completed={[0, 1, 2, 3, 4]} onComplete={vi.fn()} />);
    expect(screen.getByRole('img', { name: /fully powered dance floor/ })).toBeVisible();
  });
});
