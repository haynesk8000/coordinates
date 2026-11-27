import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RiverRescue, SkyDelivery } from '../components/funzone/RelativeTravelGames';
import { riverChallenges, skyChallenges } from '../physics/relativeTravelGames';

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => setTimeout(() => callback(performance.now()), 16));
  vi.stubGlobal('cancelAnimationFrame', (id: number) => clearTimeout(id));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });
const finish = () => act(() => { vi.advanceTimersByTime(2300); });
const start = () => fireEvent.click(screen.getByRole('button', { name: 'Start' }));

describe('travel game attempts and distinct progress', () => {
  it('allows a failed river crossing to be replayed and adjusted without duplicating attempt or rescue records', () => {
    const onSuccess = vi.fn();
    const onFailure = vi.fn();
    render(<RiverRescue onSuccess={onSuccess} onFailure={onFailure} />);
    start();
    fireEvent.change(screen.getByLabelText('River Rescue heading'), { target: { value: '70' } });
    fireEvent.change(screen.getByLabelText('Predict your landing'), { target: { value: 'downstream' } });
    fireEvent.click(screen.getByRole('button', { name: 'Launch' }));
    finish();
    expect(screen.getByText(/You missed the target/)).toBeInTheDocument();
    expect(onFailure).toHaveBeenCalledTimes(1);
    expect(onSuccess).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('Predict your landing'), { target: { value: 'inside' } });
    expect(screen.getByText(/Your prediction matched the motion/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Replay' }));
    finish();
    expect(onFailure).toHaveBeenCalledTimes(1);
    fireEvent.change(screen.getByLabelText('River Rescue heading'), { target: { value: '0' } });
    fireEvent.change(screen.getByLabelText('Predict your landing'), { target: { value: 'inside' } });
    fireEvent.click(screen.getByRole('button', { name: 'Launch' }));
    finish();
    expect(screen.getByText(/Rescue successful/)).toBeInTheDocument();
    expect(onSuccess).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Replay' }));
    expect(screen.getByRole('button', { name: 'Next Challenge' })).toBeDisabled();
    finish();
    expect(onSuccess).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Next Challenge' }));
    expect(screen.getByText(/Campers rescued: 1 \/ 5 · Challenge 2/)).toBeInTheDocument();
    expect(screen.getByLabelText('River Rescue heading')).not.toBeDisabled();
    fireEvent.change(screen.getByLabelText('Predict your landing'), { target: { value: 'inside' } });
    expect(screen.getByRole('button', { name: 'Launch' })).not.toBeDisabled();
  });

  it.each([
    { name: 'river', Component: RiverRescue, challenges: riverChallenges, heading: 'River Rescue heading', speed: 'Boat speed relative to water', prediction: 'Predict your landing', launch: 'Launch', victory: 'All five campers are safe!' },
    { name: 'sky', Component: SkyDelivery, challenges: skyChallenges, heading: 'Sky Delivery heading', speed: 'Plane airspeed', prediction: 'Predict your ground-track direction', launch: 'Take Off', victory: 'Five deliveries — the town is celebrating!' },
  ])('wins $name only after five distinct successful animated challenges', ({ Component, challenges, heading, speed, prediction, launch, victory }) => {
    const onSuccess = vi.fn();
    const onFailure = vi.fn();
    render(<Component onSuccess={onSuccess} onFailure={onFailure} />);
    start();
    challenges.forEach((challenge, index) => {
      fireEvent.change(screen.getByLabelText(heading), { target: { value: String(challenge.solutionHeading) } });
      const speedControl = screen.getByLabelText(speed);
      if (!(speedControl as HTMLInputElement).disabled) fireEvent.change(speedControl, { target: { value: String(challenge.speed) } });
      fireEvent.change(screen.getByLabelText(prediction), { target: { value: launch === 'Launch' ? 'inside' : 'north' } });
      fireEvent.click(screen.getByRole('button', { name: launch }));
      expect(onSuccess).toHaveBeenCalledTimes(index);
      finish();
      expect(onSuccess).toHaveBeenCalledTimes(index + 1);
      if (index < 4) {
        expect(screen.queryByText(victory)).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Next Challenge' }));
      }
    });
    expect(screen.getByText(victory)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Next Challenge' })).not.toBeInTheDocument();
    expect(onFailure).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Replay' }));
    finish();
    expect(onSuccess).toHaveBeenCalledTimes(5);
  });
});
