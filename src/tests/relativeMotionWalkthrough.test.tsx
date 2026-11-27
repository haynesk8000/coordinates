import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { RelativeMotionModule } from '../components/RelativeMotionModule';

const storageKey = 'physics-motion-lab-relative-motion-walkthrough-v1';
const choices = [
  'v⃗B/G = v⃗B/W + v⃗W/G',
  'v⃗B/G = v⃗B/W − v⃗W/G',
  'v⃗B/G = v⃗W/G − v⃗B/W',
  'v⃗B/G = v⃗B/W × v⃗W/G',
];

beforeEach(() => localStorage.clear());

describe('Relative Motion walkthrough frame equation', () => {
  it('renders all four vector choices as math while preserving retry, completion, and navigation', () => {
    localStorage.setItem(storageKey, JSON.stringify([0, 1, 2, 3, 4]));
    render(<RelativeMotionModule />);
    fireEvent.click(screen.getByRole('button', { name: 'Continue walkthrough' }));
    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByText('Relative Motion · Step 6 of 8')).toBeVisible();
    expect(dialog.getByText("Which vector equation correctly relates the boat's velocity relative to the ground?")).toBeVisible();
    const buttons = choices.map((choice) => dialog.getByRole('button', { name: choice }));
    expect(buttons).toHaveLength(4);
    for (const button of buttons) {
      expect(button.querySelector('.katex')).not.toBeNull();
      expect(button.querySelector('.katex-error')).toBeNull();
      expect(button.querySelectorAll('math msub')).toHaveLength(3);
      expect(button.querySelectorAll('math mover')).toHaveLength(3);
      expect(button.querySelector('.katex-html')?.textContent).not.toContain('\\vec');
    }
    const math = buttons.map((button) => button.querySelector('annotation')!.textContent);
    expect(math[0]).toContain('+');
    expect(math[1]).toContain('-');
    expect(math[2]).toMatch(/W\/G.*-.*B\/W/);
    expect(math[3]).toContain('\\times');
    expect(dialog.getByRole('button', { name: 'Next' })).toBeDisabled();

    fireEvent.click(buttons[1]);
    expect(dialog.getByText('Not quite')).toBeVisible();
    expect(buttons[1]).toBeDisabled();
    expect(dialog.getByRole('button', { name: 'Next' })).toBeDisabled();
    expect(JSON.parse(localStorage.getItem(storageKey)!)).toEqual([0, 1, 2, 3, 4]);

    fireEvent.click(buttons[0]);
    expect(dialog.getByText('Correct')).toBeVisible();
    expect(dialog.getByText('The shared middle subscript (W) links the chain: boat relative to water, plus water relative to ground, gives boat relative to ground.')).toBeVisible();
    expect(buttons.every((button) => button.hasAttribute('disabled'))).toBe(true);
    expect(JSON.parse(localStorage.getItem(storageKey)!)).toEqual([0, 1, 2, 3, 4, 5]);
    fireEvent.click(dialog.getByRole('button', { name: 'Next' }));
    expect(dialog.getByRole('heading', { name: 'Let the Boat Dominate the Current' })).toBeVisible();
    fireEvent.click(dialog.getByRole('button', { name: 'Previous' }));
    expect(dialog.getByRole('heading', { name: 'Check: The Frame Equation' })).toBeVisible();
    expect(dialog.getByRole('button', { name: 'Next' })).toBeEnabled();
  });

  it('requires a 3 m/s current before the boat-speed task can complete', () => {
    localStorage.setItem(storageKey, JSON.stringify([0, 1, 2, 3, 4, 5]));
    render(<RelativeMotionModule />);
    const current = screen.getByRole('slider', { name: 'Current speed' });
    const boat = screen.getByRole('slider', { name: 'Boat speed through water' });
    // Step 5 leaves the current at zero; Step 7 must explicitly restore it.
    fireEvent.change(current, { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continue walkthrough' }));
    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByText('Relative Motion · Step 7 of 8')).toBeVisible();
    const instructions = dialog.getAllByRole('listitem');
    expect(instructions[0]).toHaveTextContent('Set Current speed to 3 m/s.');
    expect(instructions[1]).toHaveTextContent('Raise Boat speed through water well above Current speed.');
    expect(dialog.getByRole('button', { name: 'Next' })).toBeDisabled();

    fireEvent.change(boat, { target: { value: '8' } });
    expect(dialog.getByRole('button', { name: 'Next' })).toBeDisabled();
    fireEvent.change(current, { target: { value: '2' } });
    expect(dialog.getByRole('button', { name: 'Next' })).toBeDisabled();
    expect(JSON.parse(localStorage.getItem(storageKey)!)).not.toContain(6);

    fireEvent.change(boat, { target: { value: '4.4' } });
    fireEvent.change(current, { target: { value: '3' } });
    expect(dialog.getByRole('button', { name: 'Next' })).toBeDisabled();
    expect(JSON.parse(localStorage.getItem(storageKey)!)).not.toContain(6);
    fireEvent.change(boat, { target: { value: '4.5' } });
    expect(dialog.getByText('Task complete — nice work.')).toBeVisible();
    expect(dialog.getByRole('button', { name: 'Next' })).toBeEnabled();
    expect(JSON.parse(localStorage.getItem(storageKey)!)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    fireEvent.click(dialog.getByRole('button', { name: 'Next' }));
    expect(dialog.getByRole('heading', { name: 'Mastery Check' })).toBeVisible();
  });
});
