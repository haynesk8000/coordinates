import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MotionDiagramFunZone } from '../components/funzone/MotionDiagramFunZone';

vi.mock('../physics/motionChallengeGames', async (importOriginal) => {
  const original = await importOriginal<typeof import('../physics/motionChallengeGames')>();
  return {
    ...original,
    generateChallenge: (round: number) => ({
      ...original.generateChallenge(round, 42),
      motion: original.MOTION_PROFILES.find((motion) => motion.id === 'reversing')!,
      object: original.MOVING_OBJECTS[0],
    }),
  };
});

let callbacks: Map<number, FrameRequestCallback>;
let frameId = 0;
const frameAt = (timestamp: number) => act(() => {
  const pending = [...callbacks.values()];
  callbacks.clear();
  pending.forEach((callback) => callback(timestamp));
});
const visibleObject = () => screen.getAllByTestId('moving-motion-object').find((object) => !object.closest('[hidden]'))!;

beforeEach(() => {
  localStorage.clear();
  callbacks = new Map();
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    callbacks.set(++frameId, callback);
    return frameId;
  });
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => { callbacks.delete(id); });
});
afterEach(() => vi.restoreAllMocks());

describe('direction-facing replays shared by all three Motion Diagrams games', () => {
  it.each(['Oil Strike!', 'Rocket Rescue', 'Acceleration Celebration'])('updates %s facing from velocity, preserves its center at mirroring, and resets on replay', (name) => {
    render(<MotionDiagramFunZone />);
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Fun Zone activities' })).getByRole('button', { name: new RegExp(name) }));
    expect(visibleObject()).toHaveAttribute('data-facing', 'right');
    frameAt(0);
    frameAt(1500);
    const rightwardTransform = visibleObject().getAttribute('transform');
    expect(visibleObject()).toHaveAttribute('data-facing', 'right');
    frameAt(2000);
    expect(visibleObject()).toHaveAttribute('data-facing', 'right');
    frameAt(2000.001);
    expect(visibleObject()).toHaveAttribute('data-facing', 'left');
    frameAt(2500);
    expect(visibleObject()).toHaveAttribute('data-facing', 'left');
    // For v0=2, a=-1 the positions at 1.5 s and 2.5 s are identical.
    expect(visibleObject().getAttribute('transform')).toBe(rightwardTransform);
    expect(visibleObject().querySelector('g')).toHaveAttribute('transform', 'scale(-1 1)');
    fireEvent.click(screen.getByRole('button', { name: 'Replay motion' }));
    expect(visibleObject()).toHaveAttribute('data-facing', 'right');
    expect(visibleObject().querySelector('g')).toHaveAttribute('transform', 'scale(1 1)');
    expect(screen.getByLabelText('0 total points from 0 attempts')).toBeVisible();
  });
});
