import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { WhoseMotionGame } from '../components/funzone/RelativeObserverGame';
import { observedPosition, observedVelocity, observerAnswerPositions, observerChallenges, observerChoices, velocityAnswer, type MotionObserver } from '../physics/relativeObserverGame';

const objects: MotionObserver[] = ['road', 'bus', 'passenger'];

describe('observer motion transformations', () => {
  it('keeps every observer stationary and preserves physical separations in every frame', () => {
    for (const challenge of observerChallenges) {
      for (const frame of objects) {
        expect(observedVelocity(challenge, frame, frame)).toBe(0);
        expect(observedPosition(challenge, frame, frame, 3)).toBe(0);
        for (const first of objects) for (const second of objects) {
          const separation = observedPosition(challenge, first, frame, 2) - observedPosition(challenge, second, frame, 2);
          const roadSeparation = observedPosition(challenge, first, 'road', 2) - observedPosition(challenge, second, 'road', 2);
          expect(separation).toBeCloseTo(roadSeparation);
          expect(observedVelocity(challenge, first, frame) - observedVelocity(challenge, second, frame)).toBe(observedVelocity(challenge, first, second));
        }
      }
    }
  });

  it('covers front, rear, standing, road-stationary, and negative bus motion', () => {
    expect(observerChallenges.some(c => c.walkingVelocity > 0)).toBe(true);
    expect(observerChallenges.some(c => c.walkingVelocity < 0)).toBe(true);
    expect(observerChallenges.some(c => c.walkingVelocity === 0)).toBe(true);
    expect(observerChallenges.some(c => c.busVelocity !== 0 && c.busVelocity + c.walkingVelocity === 0)).toBe(true);
    expect(observerChallenges.some(c => c.busVelocity < 0)).toBe(true);
  });

  it('provides exactly one correct choice and balances positions without changing challenge order', () => {
    for (let seed = 0; seed < 4; seed++) {
      const slots = observerAnswerPositions(() => seed / 4);
      const positions = observerChallenges.map((challenge, round) => {
        const answer = observedVelocity(challenge, challenge.target, challenge.observer);
        const choices = observerChoices(answer, slots[round]);
        expect(new Set(choices).size).toBe(4);
        expect(choices.filter(choice => choice === answer)).toHaveLength(1);
        return choices.indexOf(answer);
      });
      expect(new Set(positions.slice(0, 4)).size).toBe(4);
    }
  });
});

describe('Whose Motion progress', () => {
  it('allows retries and replay but awards each successful challenge once', () => {
    const onSuccess = vi.fn();
    const onFailure = vi.fn();
    render(<WhoseMotionGame onSuccess={onSuccess} onFailure={onFailure} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    const first = observerChallenges[0];
    const firstAnswer = observedVelocity(first, first.target, first.observer);
    fireEvent.click(within(screen.getByRole('group', { name: 'Velocity answers' })).getByRole('button', { name: velocityAnswer(firstAnswer + 2) }));
    expect(onFailure).toHaveBeenCalledTimes(1);
    expect(onSuccess).not.toHaveBeenCalled();
    for (const [round, challenge] of observerChallenges.entries()) {
      const answer = observedVelocity(challenge, challenge.target, challenge.observer);
      const correct = within(screen.getByRole('group', { name: 'Velocity answers' })).getByRole('button', { name: velocityAnswer(answer) });
      fireEvent.click(correct);
      fireEvent.click(correct);
      fireEvent.click(screen.getByRole('button', { name: 'Replay' }));
      fireEvent.click(screen.getByRole('button', { name: 'View from passenger' }));
      expect(onSuccess).toHaveBeenCalledTimes(round + 1);
      expect(onFailure).toHaveBeenCalledTimes(1);
      if (round < 4) fireEvent.click(screen.getByRole('button', { name: 'Next Challenge' }));
    }
    expect(screen.getByText(/Five lights!/)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Next Challenge' })).not.toBeInTheDocument();
  });
});
