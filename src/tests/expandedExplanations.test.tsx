import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { ProjectileMotionModule } from '../components/ProjectileMotionModule';
import { MotionDiagramsModule } from '../components/MotionDiagramsModule';
import { RelativeMotionModule } from '../components/RelativeMotionModule';
import { CircularMotionModule } from '../components/CircularMotionModule';

const topics = [
  { name: 'Projectile Motion', Component: ProjectileMotionModule, heading: 'Build the motion from components', content: /air resistance/i },
  { name: 'Motion Diagrams', Component: MotionDiagramsModule, heading: 'Read dots before reaching for equations', content: /negative acceleration/i },
  { name: 'Relative Motion', Component: RelativeMotionModule, heading: 'Name the frame before using a number', content: /relative speed/i },
  { name: 'Uniform Circular Motion', Component: CircularMotionModule, heading: 'Constant speed can still mean acceleration', content: /centripetal/i },
];

beforeEach(() => localStorage.clear());

describe('expanded learning explanations', () => {
  it.each(topics)('provides navigable equations, worked examples, assumptions, and misconceptions for $name', ({ Component, heading, content }) => {
    render(<Component />);
    fireEvent.click(screen.getByRole('tab', { name: 'Explain' }));
    const article = screen.getByRole('article', { name: heading });
    expect(within(article).getByRole('heading', { name: heading })).toBeVisible();
    expect(article).toHaveTextContent(content);
    expect(within(article).getAllByRole('heading', { name: /worked example/i }).length).toBeGreaterThanOrEqual(1);
    expect(within(article).getByRole('heading', { name: /misconceptions/i })).toBeVisible();
    expect(article.textContent).toMatch(/assum|model|limitation/i);
    expect(article.querySelector('dl')).not.toBeNull();
    expect(article.querySelectorAll('.katex').length).toBeGreaterThanOrEqual(5);
    expect(article.querySelectorAll('.katex-error')).toHaveLength(0);
    expect(within(article).getAllByRole('img').length).toBeGreaterThanOrEqual(1);
    const links = within(within(article).getByRole('navigation')).getAllByRole('link');
    expect(links.length).toBeGreaterThanOrEqual(6);
    for (const link of links) {
      const target = document.getElementById(link.getAttribute('href')!.slice(1));
      expect(target).not.toBeNull();
      expect(article.contains(target)).toBe(true);
      expect(target!.querySelector('h3')).not.toBeNull();
    }
    // The expanded article preserves navigation back to the existing quiz.
    fireEvent.click(screen.getByRole('tab', { name: 'Quiz' }));
    expect(document.querySelectorAll('.quiz-card .choice-grid button')).toHaveLength(4);
  });

  it('renders Relative Motion vector relationships as math with arrows and frame subscripts', () => {
    render(<RelativeMotionModule />);
    fireEvent.click(screen.getByRole('tab', { name: 'Explain' }));
    const article = screen.getByRole('article', { name: 'Name the frame before using a number' });
    expect(article.querySelectorAll('math mover').length).toBeGreaterThanOrEqual(9);
    expect(article.querySelectorAll('math msub').length).toBeGreaterThanOrEqual(9);
    const formulas = [...article.querySelectorAll('annotation')].map((node) => node.textContent).join('\n');
    expect(formulas).toMatch(/\\vec/);
    expect(formulas).toMatch(/A\/B/);
    expect(formulas).toMatch(/B\/C/);
    const walker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT);
    const plainText: string[] = [];
    while (walker.nextNode()) {
      if (!walker.currentNode.parentElement?.closest('.katex')) plainText.push(walker.currentNode.textContent ?? '');
    }
    expect(plainText.join(' ')).not.toMatch(/v⃗|\\vec/);
    expect(article.querySelector('.katex-html')?.textContent).not.toContain('\\vec');
  });

  it('connects the Motion Diagrams explanation to the current controls and validates the reversal example', () => {
    render(<MotionDiagramsModule />);
    fireEvent.change(screen.getByLabelText('Initial velocity'), { target: { value: '4' } });
    fireEvent.change(screen.getByLabelText('Acceleration'), { target: { value: '-2' } });
    fireEvent.change(screen.getByLabelText('Time interval'), { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText('Focus dot'), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('tab', { name: 'Explain' }));
    const article = screen.getByRole('article', { name: 'Read dots before reaching for equations' });
    expect(article).toHaveTextContent('Focused dot 2 is at 2 s: position 4 m and velocity 0 m/s.');
    const table = within(article).getByRole('table', { name: 'Equal-time measurements for the cart' });
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows.map((row) => [...row.querySelectorAll('th,td')].map((cell) => cell.textContent))).toEqual([
      ['0', '0', '+4'], ['1', '3', '+2'], ['2', '4', '0'], ['3', '3', '−2'],
    ]);
    expect(article).toHaveTextContent('Oil Strike!');
    expect(article).toHaveTextContent('Rocket Rescue');
    expect(article).toHaveTextContent('Acceleration Celebration');
  });
});
