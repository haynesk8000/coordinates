import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RiverRescue } from '../components/funzone/RelativeTravelGames';
import { riverChallenges } from '../physics/relativeTravelGames';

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
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Launch' })).toBeEnabled();
    fireEvent.change(screen.getByLabelText('River Rescue heading'), { target: { value: '70' } });
    fireEvent.click(screen.getByRole('button', { name: 'Launch' }));
    finish();
    expect(screen.getByText(/You missed the target/)).toBeInTheDocument();
    expect(onFailure).toHaveBeenCalledTimes(1);
    expect(onSuccess).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Replay' }));
    finish();
    expect(onFailure).toHaveBeenCalledTimes(1);
    fireEvent.change(screen.getByLabelText('River Rescue heading'), { target: { value: '0' } });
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
    expect(screen.getByRole('button', { name: 'Launch' })).not.toBeDisabled();
  });

  it('wins only after five distinct successful river challenges without a prediction gate', () => {
    const onSuccess = vi.fn();
    const onFailure = vi.fn();
    render(<RiverRescue onSuccess={onSuccess} onFailure={onFailure} />);
    start();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Launch' })).toBeEnabled();
    riverChallenges.forEach((challenge, index) => {
      fireEvent.change(screen.getByLabelText('River Rescue heading'), { target: { value: String(challenge.solutionHeading) } });
      const speedControl = screen.getByLabelText('Boat speed relative to water');
      if (!(speedControl as HTMLInputElement).disabled) fireEvent.change(speedControl, { target: { value: String(challenge.speed) } });
      fireEvent.click(screen.getByRole('button', { name: 'Launch' }));
      expect(onSuccess).toHaveBeenCalledTimes(index);
      finish();
      expect(onSuccess).toHaveBeenCalledTimes(index + 1);
      if (index < 4) {
        expect(screen.queryByText('All five campers are safe!')).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Next Challenge' }));
      }
    });
    expect(screen.getByText('All five campers are safe!')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Next Challenge' })).not.toBeInTheDocument();
    expect(onFailure).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Replay' }));
    finish();
    expect(onSuccess).toHaveBeenCalledTimes(5);
  });
});
