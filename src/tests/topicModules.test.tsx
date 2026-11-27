import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderAuthenticatedApp } from './renderAuthenticatedApp';

const topics = () => within(screen.getByRole('tablist', { name: 'Physics topics' }));
const activePanel = () => within(screen.getByRole('tabpanel'));

describe('interactive physics topic modules', () => {
  beforeEach(() => window.localStorage.clear());

  it('updates projectile measurements and provides walkthrough progress', () => {
    renderAuthenticatedApp();
    fireEvent.click(topics().getByRole('tab', { name: 'Projectile Motion' }));

    const speed = activePanel().getByLabelText('Launch speed');
    fireEvent.change(speed, { target: { value: '25' } });
    expect(speed).toHaveValue('25');
    expect(activePanel().getByRole('heading', { name: 'Live Components' })).toBeVisible();
    expect(activePanel().getByLabelText('Projectile Motion walkthrough progress')).toBeVisible();
  });

  it('supports the full 0 to 90 degree projectile launch-angle range', () => {
    renderAuthenticatedApp();
    fireEvent.click(topics().getByRole('tab', { name: 'Projectile Motion' }));

    const angle = activePanel().getByLabelText('Launch angle');
    expect(angle).toHaveAttribute('min', '0');
    expect(angle).toHaveAttribute('max', '90');

    fireEvent.change(angle, { target: { value: '90' } });
    expect(angle).toHaveValue('90');
  });

  it('keeps the projectile trajectory display scale fixed as inputs change', () => {
    renderAuthenticatedApp();
    fireEvent.click(topics().getByRole('tab', { name: 'Projectile Motion' }));

    const scene = activePanel().getByRole('img', { name: /Projectile trajectory/ });
    const initialPath = scene.querySelector('.topic-path')?.getAttribute('d');
    fireEvent.change(activePanel().getByLabelText('Launch speed'), { target: { value: '30' } });
    fireEvent.change(activePanel().getByLabelText('Launch angle'), { target: { value: '90' } });
    const changedPath = scene.querySelector('.topic-path')?.getAttribute('d');

    expect(scene).toHaveAttribute('viewBox', '0 0 720 380');
    expect(changedPath).not.toEqual(initialPath);
  });

  it('supports motion presets and immediate quiz feedback', () => {
    renderAuthenticatedApp();
    fireEvent.click(topics().getByRole('tab', { name: 'Motion Diagrams' }));
    fireEvent.click(activePanel().getByRole('button', { name: 'Reverse direction' }));
    expect(activePanel().getByRole('button', { name: /Start walkthrough/ })).toBeVisible();

    fireEvent.click(activePanel().getByRole('tab', { name: 'Quiz' }));
    const quiz = document.querySelector('.quiz-card')!;
    fireEvent.click(within(quiz as HTMLElement).getAllByRole('button')[0]);
    expect(activePanel().getByRole('status')).toBeVisible();
  });

  it('exposes reference-frame and circular-motion controls', () => {
    renderAuthenticatedApp();
    fireEvent.click(topics().getByRole('tab', { name: 'Relative Motion' }));
    const frameEquation = activePanel().getByLabelText('Velocity of the boat relative to the ground equals velocity of the boat relative to the water plus velocity of the water relative to the ground');
    expect(frameEquation).toBeVisible();
    expect(frameEquation.querySelector('.katex')).not.toBeNull();
    expect(frameEquation.querySelectorAll('math msub')).toHaveLength(3);
    expect(frameEquation.querySelectorAll('math mover')).toHaveLength(3);
    expect(frameEquation.querySelector('.katex-error')).toBeNull();

    fireEvent.click(topics().getByRole('tab', { name: 'Uniform Circular Motion' }));
    fireEvent.click(activePanel().getByRole('button', { name: 'Clockwise' }));
    expect(activePanel().getAllByText('Clockwise').length).toBeGreaterThan(0);
    expect(activePanel().getByLabelText('Uniform Circular Motion walkthrough progress')).toBeVisible();
  });
});
