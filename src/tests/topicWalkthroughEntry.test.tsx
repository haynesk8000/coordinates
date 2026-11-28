import { useState } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TopicWalkthrough, type WalkthroughStep } from '../components/walkthroughs/TopicWalkthrough';

const key = 'physics-motion-lab-step-entry-test-v1';
const dialog = () => within(screen.getByRole('dialog'));
function Harness({ onFirst, onTask, onLast }: { onFirst: () => void; onTask: () => void; onLast: () => void }) {
  const [value, setValue] = useState(5);
  const [renders, setRenders] = useState(0);
  // Deliberately recreate callbacks and metadata on every control update.
  const steps: WalkthroughStep[] = [
    { type: 'concept', title: 'First', body: 'An introduction.', onEnter: () => onFirst() },
    { type: 'task', title: 'Task', instructions: ['Set workspace value to one.'], hint: 'Use the workspace control.', observation: 'The value changes.', explanation: 'Each entry resets the workspace.', complete: value === 1, onEnter: () => { onTask(); setValue(0); } },
    { type: 'concept', title: 'Last', body: 'Finished.', onEnter: () => onLast() },
  ];
  return <><label>Workspace value<input type="number" value={value} onChange={(event) => setValue(Number(event.target.value))} /></label><button onClick={() => setRenders(renders + 1)}>Rerender {renders}</button><TopicWalkthrough label="Entry Test" storageKey={key} steps={steps} allowRestart /></>;
}
describe('walkthrough step entry lifecycle', () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
  it('runs entry setup once for each navigation entry, never for ordinary renders', () => {
    const onFirst = vi.fn(); const onTask = vi.fn(); const onLast = vi.fn();
    render(<Harness onFirst={onFirst} onTask={onTask} onLast={onLast} />);
    expect(onFirst).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Start walkthrough' }));
    expect(onFirst).toHaveBeenCalledTimes(1);
    fireEvent.click(dialog().getByRole('button', { name: 'Next' }));
    expect(onTask).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText('Workspace value')).toHaveValue(0);
    fireEvent.change(screen.getByLabelText('Workspace value'), { target: { value: '4' } });
    fireEvent.click(screen.getByRole('button', { name: 'Rerender 0' }));
    expect(onTask).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText('Workspace value')).toHaveValue(4);
    fireEvent.click(dialog().getByRole('button', { name: 'Close walkthrough' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue walkthrough' }));
    expect(onTask).toHaveBeenCalledTimes(2);
    expect(screen.getByLabelText('Workspace value')).toHaveValue(0);
    fireEvent.change(screen.getByLabelText('Workspace value'), { target: { value: '1' } });
    fireEvent.click(dialog().getByRole('button', { name: 'Next' }));
    expect(onLast).toHaveBeenCalledTimes(1);
    fireEvent.click(dialog().getByRole('button', { name: 'Previous' }));
    expect(onTask).toHaveBeenCalledTimes(3);
    expect(screen.getByLabelText('Workspace value')).toHaveValue(0);
    expect(dialog().getByRole('button', { name: 'Next' })).toBeDisabled();
    expect(JSON.parse(localStorage.getItem(key)!)).toEqual([0, 1, 2]);
    fireEvent.click(screen.getByRole('button', { name: 'Restart walkthrough' }));
    expect(onFirst).toHaveBeenCalledTimes(2);
    expect(dialog().getByRole('heading', { name: 'First' })).toBeVisible();
    fireEvent.click(dialog().getByRole('button', { name: 'Next' }));
    expect(onTask).toHaveBeenCalledTimes(4);
    expect(screen.getByLabelText('Workspace value')).toHaveValue(0);
    expect(JSON.parse(localStorage.getItem(key)!)).toEqual([0, 1, 2]);
  });

  it('keeps restart opt-in for other topic walkthroughs', () => {
    render(<TopicWalkthrough label="Other" storageKey={key} steps={[{ type: 'concept', title: 'Concept', body: 'A concept.' }]} />);
    expect(screen.queryByRole('button', { name: 'Restart walkthrough' })).not.toBeInTheDocument();
  });
});
