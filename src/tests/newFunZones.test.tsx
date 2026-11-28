import { act, fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderAuthenticatedApp } from './renderAuthenticatedApp';

const topics = () => within(screen.getByRole('tablist', { name: 'Physics topics' }));

const openTopicFunZone = (topicName: string) => {
  renderAuthenticatedApp();
  fireEvent.click(topics().getByRole('tab', { name: topicName }));
  fireEvent.click(screen.getByRole('tab', { name: 'Fun Zone' }));
};

describe('Fun Zone for every topic', () => {
  beforeEach(() => window.localStorage.clear());

  it('provides five new Uniform Circular Motion games', () => {
    openTopicFunZone('Uniform Circular Motion');

    expect(screen.getByRole('tab', { name: 'Fun Zone' })).toHaveAttribute('aria-selected', 'true');
    const selector = screen.getByRole('navigation', { name: 'Fun Zone activities' });
    expect(within(selector).getAllByRole('button')).toHaveLength(5);
    for (const name of ['Orbital Challenge', 'Carnival Wheel Commander', 'Raceway Curve Master', 'Release to Rescue', 'Spin Lab Showdown']) {
      fireEvent.click(within(selector).getByRole('button', { name: new RegExp(name) }));
      expect(screen.getByRole('heading', { name })).toBeVisible();
    }
    expect(screen.queryByRole('heading', { name: 'Period Predictor' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Radial Racer' })).not.toBeInTheDocument();
  });

  it('provides the three remaining Relative Motion games', () => {
    openTopicFunZone('Relative Motion');

    expect(screen.getByRole('tab', { name: 'Fun Zone' })).toHaveAttribute('aria-selected', 'true');
    const selector = screen.getByRole('navigation', { name: 'Fun Zone activities' });
    expect(within(selector).getAllByRole('button')).toHaveLength(3);
    for (const name of ['River Rescue', 'Catch That Truck!', 'Whose Motion Is It?']) {
      fireEvent.click(within(selector).getByRole('button', { name: new RegExp(name.replace(/[!?]/g, '.')) }));
      expect(screen.getByRole('heading', { name })).toBeVisible();
    }
    expect(screen.queryByRole('heading', { name: 'Current Navigator' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Frame Namer' })).not.toBeInTheDocument();
  });

  it('replaces the Motion Diagrams arcade with three motion matching games', () => {
    openTopicFunZone('Motion Diagrams');
    const selector = screen.getByRole('navigation', { name: 'Fun Zone activities' });
    expect(within(selector).getAllByRole('button')).toHaveLength(3);
    expect(within(selector).queryByRole('button', { name: /Spacing Sleuth|Slope Detective/ })).not.toBeInTheDocument();
    for (const name of ['Oil Strike! — Match the Motion', 'Rocket Rescue — Match the Synchronized Graphs', 'Acceleration Celebration — Power the Carnival']) {
      fireEvent.click(within(selector).getByRole('button', { name: new RegExp(name) }));
      expect(screen.getByRole('heading', { name })).toBeVisible();
    }
  });

  it('keeps only Cannon Game in the Projectile Motion arcade', () => {
    openTopicFunZone('Projectile Motion');

    const selector = screen.getByRole('navigation', { name: 'Fun Zone activities' });
    expect(within(selector).getAllByRole('button')).toHaveLength(1);
    expect(screen.getByRole('heading', { name: 'Cannon Game' })).toBeVisible();
    expect(screen.queryByRole('group', { name: 'Difficulty mode' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Difficulty \d+%/)).not.toBeInTheDocument();
    expect(within(selector).queryByRole('button', { name: /Range Rocket/ })).not.toBeInTheDocument();
    expect(within(selector).queryByRole('button', { name: /Vector Detective/ })).not.toBeInTheDocument();
  });

  it('lets a Projectile Motion player fire the cannon and see landing feedback', async () => {
    vi.useFakeTimers();
    try {
      openTopicFunZone('Projectile Motion');
      expect(screen.getByRole('heading', { name: 'Cannon Game' })).toBeVisible();
      expect(screen.getByText(/Target distance:/)).toBeVisible();
      fireEvent.click(screen.getByRole('button', { name: 'Fire!' }));
      await act(async () => { await vi.advanceTimersByTimeAsync(1200); });
      expect(screen.getByRole('status')).toBeVisible();
      expect(screen.getByText(/Landing distance:/)).toBeVisible();
      expect(screen.getByLabelText(/total points from 1 attempts/)).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('cross-topic progress dashboard', () => {
  beforeEach(() => window.localStorage.clear());

  it('shows a summary card for every topic once opened', () => {
    renderAuthenticatedApp();
    fireEvent.click(screen.getByRole('tab', { name: 'My Progress' }));

    expect(screen.getByRole('heading', { name: 'My Progress' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Coordinate Systems' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Projectile Motion' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Uniform Circular Motion' })).toBeVisible();
  });

  it('counts only current Motion Diagrams activities while retaining retired records', () => {
    const key = 'physics-motion-lab-motion-diagrams-funzone-v1';
    const saved = {
      spacing: { correct: 20, attempts: 30, streak: 0 },
      graph: { correct: 10, attempts: 15, streak: 0 },
      missing: { correct: 2, attempts: 3, streak: 1 },
      delivery: { correct: 1, attempts: 2, streak: 0 },
      'oil-strike': { correct: 2, attempts: 3, streak: 1 },
      'rocket-rescue': { correct: 1, attempts: 2, streak: 0 },
    };
    localStorage.setItem(key, JSON.stringify(saved));
    renderAuthenticatedApp();
    fireEvent.click(screen.getByRole('tab', { name: 'My Progress' }));
    const card = screen.getByRole('tabpanel', { name: 'My Progress' }).querySelector('[data-topic="motion-diagrams"]')!;
    expect(within(card as HTMLElement).queryByText(/Spacing Sleuth|Slope Detective/)).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(key)!).spacing).toEqual(saved.spacing);
    expect(JSON.parse(localStorage.getItem(key)!).graph).toEqual(saved.graph);
  });

  it('counts current Relative Motion games while retaining retired records', () => {
    const key = 'physics-motion-lab-relative-motion-funzone-v1';
    const retired = { correct: 20, attempts: 30, streak: 0 };
    localStorage.setItem(key, JSON.stringify({ combine: retired, notation: retired, 'river-rescue': { correct: 2, attempts: 3, streak: 1 } }));
    renderAuthenticatedApp();
    fireEvent.click(screen.getByRole('tab', { name: 'My Progress' }));
    const card = screen.getByRole('tabpanel', { name: 'My Progress' }).querySelector('[data-topic="relative-motion"]')!;
    expect(within(card as HTMLElement).queryByText(/Sky Delivery|Space Docking Academy|Current Navigator|Frame Namer/)).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(key)!).combine).toEqual(retired);
  });
});
