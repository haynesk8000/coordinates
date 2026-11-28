import { useEffect, useRef, useState } from 'react';

export type CircularGameProps = {
  completed: readonly number[];
  onComplete: (challenge: number) => void;
  active?: boolean;
};

/** A playback clock, separate from the physical simulated duration. Increment run to replay. */
export function useCircularPlayback({ playing, run, durationMs = 3500, active = true, onFinish }: {
  playing: boolean;
  run: number;
  durationMs?: number;
  active?: boolean;
  onFinish: () => void;
}) {
  const [fraction, setFraction] = useState(0);
  const elapsed = useRef(0);
  const currentRun = useRef(run);
  const finishedRun = useRef<number | null>(null);
  const finish = useRef(onFinish);
  finish.current = onFinish;
  useEffect(() => {
    if (currentRun.current !== run) {
      currentRun.current = run;
      elapsed.current = 0;
      finishedRun.current = null;
      setFraction(0);
    }
    if (!playing || !active || finishedRun.current === run) return;
    let frame = 0;
    let previous: number | undefined;
    const tick = (now: number) => {
      if (previous !== undefined) elapsed.current += now - previous;
      previous = now;
      const next = Math.min(1, elapsed.current / Math.max(1, durationMs));
      setFraction(next);
      if (next < 1) frame = requestAnimationFrame(tick);
      else {
        finishedRun.current = run;
        finish.current();
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, run, durationMs, active]);
  // A new run renders at its initial position before the reset effect commits.
  return currentRun.current === run ? fraction : 0;
}
