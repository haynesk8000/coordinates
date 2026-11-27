import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CatchTruckGame } from '../components/funzone/RelativeTrainDockGames';

let nextFrame: FrameRequestCallback | undefined;
function tick(milliseconds: number) {
  act(() => { const callback = nextFrame; nextFrame = undefined; callback?.(milliseconds); });
}
beforeEach(() => {
  nextFrame = undefined;
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { nextFrame = callback; return 1; });
  vi.stubGlobal('cancelAnimationFrame', () => { nextFrame = undefined; });
});
afterEach(() => vi.unstubAllGlobals());

describe('truck challenge accounting', () => {
  it('awards a truck package only once and preserves credit during Replay', () => {
    const onSuccess = vi.fn();
    const onFailure = vi.fn();
    render(<CatchTruckGame onSuccess={onSuccess} onFailure={onFailure} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(screen.queryByLabelText('Predict the initial separation')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Run' })).toBeEnabled();
    expect(screen.getByRole('heading', { name: 'Catch That Truck!' })).toBeInTheDocument();
    fireEvent.change(screen.getByRole('slider'), { target: { value: '6' } });
    fireEvent.click(screen.getByRole('button', { name: 'Run' }));
    tick(0); tick(2500);
    fireEvent.click(screen.getByRole('button', { name: 'Transfer' }));
    expect(onSuccess).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Replay' }));
    tick(3000); tick(5500);
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(onFailure).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Next Challenge' })).toBeVisible();
  });
  it('runs without a prediction and lets an unchanged gap be corrected on retry', () => {
    const onSuccess = vi.fn();
    const onFailure = vi.fn();
    render(<CatchTruckGame onSuccess={onSuccess} onFailure={onFailure} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(screen.getAllByRole('combobox')).toHaveLength(1);
    expect(screen.getByLabelText('Ride Along')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Run' }));
    tick(0); tick(3750);
    expect(screen.getByText(/Equal velocities keep a nonzero gap unchanged/)).toBeInTheDocument();
    expect(onFailure).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Adjust and Retry' }));
    fireEvent.change(screen.getByRole('slider'), { target: { value: '6' } });
    fireEvent.change(screen.getByLabelText('Ride Along'), { target: { value: 'A' } });
    expect(screen.getByRole('img', { name: /Trucks in A frame/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Run' }));
    tick(4000); tick(6500);
    fireEvent.click(screen.getByRole('button', { name: 'Transfer' }));
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(onFailure).toHaveBeenCalledTimes(1);
  });

});
