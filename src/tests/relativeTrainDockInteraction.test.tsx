import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CatchTrainGame, SpaceDockingGame } from '../components/funzone/RelativeTrainDockGames';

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

describe('train and spacecraft challenge accounting', () => {
  it('awards a train package only once and preserves credit during Replay', () => {
    const onSuccess = vi.fn();
    const onFailure = vi.fn();
    render(<CatchTrainGame onSuccess={onSuccess} onFailure={onFailure} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    fireEvent.change(screen.getByRole('slider'), { target: { value: '6' } });
    fireEvent.change(screen.getByLabelText('Predict the initial separation'), { target: { value: 'Approach' } });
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
  it('requires velocity matching at the docking position and prevents duplicate failed clicks', () => {
    const onSuccess = vi.fn();
    const onFailure = vi.fn();
    render(<SpaceDockingGame onSuccess={onSuccess} onFailure={onFailure} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    fireEvent.change(screen.getByRole('slider'), { target: { value: '4' } });
    fireEvent.click(screen.getByRole('button', { name: 'Approach' }));
    tick(0); tick(1750);
    fireEvent.click(screen.getByRole('button', { name: 'Dock' }));
    fireEvent.click(screen.getByRole('button', { name: 'Dock' }));
    expect(onFailure).toHaveBeenCalledTimes(1);
    expect(onSuccess).not.toHaveBeenCalled();
    fireEvent.change(screen.getByRole('slider'), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Dock' }));
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Dock' })).toBeDisabled();
  });
});
