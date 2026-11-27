import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MovingMotionObject } from '../components/funzone/MovingMotionObject';
import { MOVING_OBJECTS } from '../physics/motionChallengeGames';

describe('directional artwork shared by moving objects', () => {
  it.each(MOVING_OBJECTS)('mirrors $name around its center while preserving position and artwork', (object) => {
    const view = render(<svg><MovingMotionObject objectId={object.id} name={object.name} x={200} facing="right" /></svg>);
    const movingObject = screen.getByTestId('moving-motion-object');
    const rightTransform = movingObject.getAttribute('transform');
    const rightArtwork = movingObject.querySelector('g')!.innerHTML;
    expect(movingObject).toHaveAttribute('data-object-id', object.id);
    expect(movingObject).toHaveAttribute('aria-label', `${object.name} facing right`);
    expect(movingObject.querySelector('g')).toHaveAttribute('transform', 'scale(1 1)');
    expect(movingObject.querySelectorAll('path,circle,rect').length).toBeGreaterThan(1);
    view.rerender(<svg><MovingMotionObject objectId={object.id} name={object.name} x={200} facing="left" /></svg>);
    expect(movingObject).toHaveAttribute('data-facing', 'left');
    expect(movingObject).toHaveAttribute('aria-label', `${object.name} facing left`);
    expect(movingObject.getAttribute('transform')).toBe(rightTransform);
    expect(movingObject.querySelector('g')).toHaveAttribute('transform', 'scale(-1 1)');
    expect(movingObject.querySelector('g')!.innerHTML).toBe(rightArtwork);
  });
});
