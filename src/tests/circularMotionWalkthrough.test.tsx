import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { CircularMotionModule } from '../components/CircularMotionModule';

const storageKey = 'physics-motion-lab-uniform-circular-motion-walkthrough-v1';
const dialog = () => within(screen.getByRole('dialog'));
const next = () => fireEvent.click(dialog().getByRole('button', { name: 'Next' }));
const previous = () => fireEvent.click(dialog().getByRole('button', { name: 'Previous' }));
const time = () => screen.getByRole('slider', { name: 'Time' });
const angularSpeed = () => screen.getByRole('slider', { name: 'Angular speed' });
const setTime = (value: number) => fireEvent.change(time(), { target: { value: String(value) } });
const setAngularSpeed = (value: number) => fireEvent.change(angularSpeed(), { target: { value: String(value) } });

beforeEach(() => localStorage.clear());

describe('Uniform Circular Motion walkthrough entry settings', () => {
  it('resets Step 2 time on forward, backward, and explicit restart entry while allowing interaction within the step', () => {
    render(<CircularMotionModule />);
    setTime(3);
    fireEvent.click(screen.getByRole('button', { name: 'Start walkthrough' }));
    next();
    expect(dialog().getByRole('heading', { name: 'Reach a Quarter Turn' })).toBeVisible();
    expect(time()).toHaveValue('0');
    expect(dialog().getByRole('button', { name: 'Next' })).toBeDisabled();

    setTime(0.8);
    fireEvent.change(screen.getByRole('slider', { name: 'Radius' }), { target: { value: '5' } });
    expect(time()).toHaveValue('0.8');
    setTime(1.3);
    expect(dialog().getByRole('button', { name: 'Next' })).toBeEnabled();
    next();
    previous();
    expect(time()).toHaveValue('0');
    expect(dialog().getByRole('button', { name: 'Next' })).toBeDisabled();
    setTime(2);
    fireEvent.click(screen.getByRole('button', { name: 'Restart walkthrough' }));
    expect(dialog().getByText('Uniform Circular Motion · Step 1 of 8')).toBeVisible();
    next();
    expect(time()).toHaveValue('0');
  });

  it('resets Step 2 on resumed entry after closing without completing it', () => {
    localStorage.setItem(storageKey, JSON.stringify([0]));
    render(<CircularMotionModule />);
    setTime(1.3);
    fireEvent.click(screen.getByRole('button', { name: 'Continue walkthrough' }));
    expect(time()).toHaveValue('0');
    expect(JSON.parse(localStorage.getItem(storageKey)!)).not.toContain(1);
    setTime(0.5);
    fireEvent.click(dialog().getByRole('button', { name: 'Close walkthrough' }));
    setTime(6);
    fireEvent.click(screen.getByRole('button', { name: 'Continue walkthrough' }));
    expect(dialog().getByText('Uniform Circular Motion · Step 2 of 8')).toBeVisible();
    expect(time()).toHaveValue('0');
  });

  it('sets Step 7 angular speed to 1 on resume, backward entry, and reopen without prematurely completing the task', () => {
    localStorage.setItem(storageKey, JSON.stringify([0, 1, 2, 3, 4, 5]));
    render(<CircularMotionModule />);
    setAngularSpeed(2.8);
    fireEvent.click(screen.getByRole('button', { name: 'Continue walkthrough' }));
    expect(dialog().getByRole('heading', { name: 'Speed Up the Rotation' })).toBeVisible();
    expect(angularSpeed()).toHaveValue('1');
    expect(dialog().getByRole('button', { name: 'Next' })).toBeDisabled();
    expect(JSON.parse(localStorage.getItem(storageKey)!)).not.toContain(6);
    expect(screen.getByText('6.28 s')).toBeVisible();

    setAngularSpeed(1.6);
    expect(angularSpeed()).toHaveValue('1.6');
    setTime(3);
    expect(angularSpeed()).toHaveValue('1.6');
    fireEvent.click(dialog().getByRole('button', { name: 'Close walkthrough' }));
    setAngularSpeed(2.7);
    fireEvent.click(screen.getByRole('button', { name: 'Continue walkthrough' }));
    expect(angularSpeed()).toHaveValue('1');
    expect(JSON.parse(localStorage.getItem(storageKey)!)).not.toContain(6);

    setAngularSpeed(2.2);
    next();
    previous();
    expect(angularSpeed()).toHaveValue('1');
    expect(dialog().getByRole('button', { name: 'Next' })).toBeDisabled();
    setAngularSpeed(2.3);
    expect(angularSpeed()).toHaveValue('2.3');
    expect(dialog().getByRole('button', { name: 'Next' })).toBeEnabled();

    fireEvent.click(screen.getByRole('button', { name: 'Restart walkthrough' }));
    next();
    setTime(0.7);
    next();
    next();
    setAngularSpeed(3);
    next();
    next();
    fireEvent.click(screen.getByRole('button', { name: 'Clockwise' }));
    next();
    expect(dialog().getByText('Uniform Circular Motion · Step 7 of 8')).toBeVisible();
    expect(angularSpeed()).toHaveValue('1');
    expect(dialog().getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('retains an accessible Fun Zone with only Orbital Challenge', () => {
    render(<CircularMotionModule />);
    const funTab = screen.getByRole('tab', { name: 'Fun Zone' });
    fireEvent.click(funTab);
    expect(funTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('heading', { name: 'Orbital Challenge' })).toBeVisible();
    expect(within(screen.getByRole('navigation', { name: 'Fun Zone activities' })).getAllByRole('button')).toHaveLength(1);
  });
});
