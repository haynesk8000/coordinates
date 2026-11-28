import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SatelliteOrbitGame } from '../components/funzone/SatelliteOrbitGame';
import { circularSpeed, getOrbitalChallenge, planets, type PlanetId } from '../physics/satelliteOrbitGame';

let nextFrame: FrameRequestCallback | undefined;
function tick(milliseconds: number) { act(() => { const callback = nextFrame; nextFrame = undefined; callback?.(milliseconds); }); }
function revolution(start = 0) { tick(start); tick(start + 6100); }
beforeEach(() => {
  nextFrame = undefined;
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { nextFrame = callback; return 1; });
  vi.stubGlobal('cancelAnimationFrame', () => { nextFrame = undefined; });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const start = () => fireEvent.click(screen.getByRole('button', { name: 'Start' }));
const answerInput = () => screen.getByLabelText('Orbital speed answer (m/s)');
const submit = (round: number, planet: PlanetId = 'mars', factor = 1) => {
  const challenge = getOrbitalChallenge(round, planet)!;
  fireEvent.change(answerInput(), { target: { value: String(circularSpeed(challenge.planet.mass, challenge.orbitalRadius) * factor) } });
  fireEvent.click(screen.getByRole('button', { name: 'Launch / Check Orbit' }));
};

describe('Orbital Challenge calculator and scale', () => {
  it('calculates scientific-notation mass and radius in SI, shows m/s and mph, and keeps results separate from submission', () => {
    const onComplete = vi.fn();
    render(<SatelliteOrbitGame completed={[]} onComplete={onComplete} />); start();
    expect(screen.getByLabelText('Gravitational constant')).toHaveAttribute('readonly');
    expect(screen.getByLabelText('Calculator orbital radius')).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Calculate Speed' })).toBeDisabled();
    const challenge = getOrbitalChallenge(0)!;
    const enteredRadius = challenge.orbitalRadius * 1.5;
    fireEvent.change(screen.getByLabelText('Calculator orbital radius'), { target: { value: String(enteredRadius / 1000) } });
    fireEvent.click(screen.getByRole('button', { name: 'Calculate Speed' }));
    const expected = circularSpeed(planets.earth.mass, enteredRadius);
    expect(screen.getByTestId('orbital-target-circle')).toHaveAttribute('data-world-radius', String(challenge.orbitalRadius));
    const parse = (text: string | null) => Number(text!.replace(/[^\d.]/g, ''));
    expect(parse(screen.getByLabelText('Calculated speed in meters per second').textContent)).toBeCloseTo(expected, 2);
    expect(parse(screen.getByLabelText('Calculated speed in miles per hour').textContent)).toBeCloseTo(expected * 3600 / 1609.344, 2);
    expect(answerInput()).toHaveValue(null);
    expect(onComplete).not.toHaveBeenCalled();
    expect(screen.queryByText(/Correct speed!/)).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Calculator radius unit'), { target: { value: 'm' } });
    expect(screen.getByLabelText('Calculator orbital radius')).toHaveValue(String(enteredRadius));
    fireEvent.change(screen.getByLabelText('Calculator planet mass (kg)'), { target: { value: '5.9722e24' } });
    fireEvent.change(screen.getByLabelText('Calculator orbital radius'), { target: { value: enteredRadius.toExponential() } });
    fireEvent.click(screen.getByRole('button', { name: 'Calculate Speed' }));
    expect(parse(screen.getByLabelText('Calculated speed in meters per second').textContent)).toBeCloseTo(expected, 2);
  });

  it('disables calculation for invalid user-entered radii in either unit and preserves mass validation', () => {
    render(<SatelliteOrbitGame completed={[0, 1, 2]} onComplete={vi.fn()} />); start();
    const input = screen.getByLabelText('Calculator orbital radius');
    const calculate = screen.getByRole('button', { name: 'Calculate Speed' });
    expect(input).toHaveValue('');
    expect(calculate).toBeDisabled();
    fireEvent.change(input, { target: { value: String(planets.mars.radius / 1000 + 300) } });
    expect(calculate).toBeEnabled();
    fireEvent.change(screen.getByLabelText('Calculator planet mass (kg)'), { target: { value: '' } });
    expect(calculate).toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent(/positive planet mass/);
    fireEvent.change(screen.getByLabelText('Calculator planet mass (kg)'), { target: { value: planets.mars.mass.toExponential() } });
    for (const radius of ['', '0', '-1', 'Infinity', 'NaN', String(planets.mars.radius / 1000)]) {
      fireEvent.change(input, { target: { value: radius } });
      expect(calculate).toBeDisabled();
      expect(screen.queryByLabelText('Calculated speed in meters per second')).not.toBeInTheDocument();
      if (radius) expect(screen.getByRole('alert')).toBeVisible();
    }
    expect(screen.getByRole('alert')).toHaveTextContent(/greater than the selected planet/);
    fireEvent.change(screen.getByLabelText('Calculator radius unit'), { target: { value: 'm' } });
    expect(calculate).toBeDisabled();
    fireEvent.change(input, { target: { value: String(planets.mars.radius + 300000) } });
    expect(calculate).toBeEnabled();
    fireEvent.click(calculate);
    expect(screen.getByLabelText('Calculated speed in meters per second')).toBeVisible();
  });

  it('uses calibrated planet-body scale and preserves the true orbital-radius ratio through zoom and fit', () => {
    const { unmount } = render(<SatelliteOrbitGame completed={[0, 1]} onComplete={vi.fn()} />); start();
    const target = screen.getByTestId('orbital-target-circle');
    const body = screen.getByTestId('orbital-planet-boundary');
    const ratio = Number(target.getAttribute('r')) / Number(body.getAttribute('r'));
    expect(ratio).toBeCloseTo(getOrbitalChallenge(2)!.orbitalRadius / planets.earth.radius, 10);
    const original = Number(target.getAttribute('r'));
    expect(screen.getByTestId('orbital-planet-image').getAttribute('href')).toContain('earth');
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(Number(target.getAttribute('r'))).toBeCloseTo(original * 1.6);
    expect(Number(target.getAttribute('r')) / Number(body.getAttribute('r'))).toBeCloseTo(ratio, 10);
    fireEvent.click(screen.getByRole('button', { name: 'Fit planet and orbit' }));
    expect(Number(target.getAttribute('r'))).toBe(original);
    unmount();
    render(<SatelliteOrbitGame completed={[0, 1, 2]} selectedPlanet="saturn" onComplete={vi.fn()} />); start();
    const saturnTarget = Number(screen.getByTestId('orbital-target-circle').getAttribute('r'));
    const saturnBody = Number(screen.getByTestId('orbital-planet-boundary').getAttribute('r'));
    expect(saturnBody).toBeCloseTo(210 / 2.4, 10);
    expect(saturnTarget / saturnBody).toBeCloseTo(getOrbitalChallenge(3, 'saturn')!.orbitalRadius / planets.saturn.radius, 10);
  });
});

describe('Orbital Challenge sequence and playback', () => {
  it('keeps illustrative low/high failures finite, retries separate, and successful circular motion continuous without replay credit', () => {
    const onComplete = vi.fn();
    render(<SatelliteOrbitGame completed={[]} onComplete={onComplete} />); start();
    expect(screen.queryByRole('button', { name: 'Next Challenge' })).not.toBeInTheDocument();
    submit(0, 'mars', .8); revolution();
    expect(screen.getByText(/Speed too low/)).toHaveTextContent(/illustrative failure/);
    expect(screen.getByText(/Exceeding circular speed/)).toBeVisible();
    expect(nextFrame).toBeUndefined();
    expect(onComplete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    submit(0, 'mars', 1.2); revolution(7000);
    expect(screen.getByText(/Speed too high/)).toHaveTextContent(/illustrative failure/);
    expect(onComplete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    submit(0); tick(14000); tick(17000);
    expect(onComplete).not.toHaveBeenCalled();
    tick(20100);
    expect(onComplete).toHaveBeenCalledExactlyOnceWith(0);
    const initial = screen.getByTestId('orbital-spacecraft').getAttribute('transform');
    tick(22000);
    expect(screen.getByTestId('orbital-spacecraft').getAttribute('transform')).not.toBe(initial);
    expect(nextFrame).toBeTypeOf('function');
    expect(onComplete).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Replay' })); revolution(23000);
    expect(onComplete).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Next Challenge' }));
    expect(screen.getByText(/Challenge 2 of 5/)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Next Challenge' })).not.toBeInTheDocument();
  });

  it('revolves outward with growing center distance and exits even the widest zoom without changing world path on zoom', () => {
    render(<SatelliteOrbitGame completed={[]} onComplete={vi.fn()} />); start();
    submit(0, 'mars', 1.2);
    const centerPosition = () => {
      const transform = screen.getByTestId('orbital-spacecraft').getAttribute('transform')!;
      const match = /translate\(([-\d.e+]+) ([-\d.e+]+)\)/.exec(transform)!;
      return { x: Number(match[1]) - 300, y: 260 - Number(match[2]) };
    };
    tick(0);
    const initial = centerPosition();
    tick(750);
    const quarterTurn = centerPosition();
    expect(quarterTurn.y).toBeGreaterThan(0);
    expect(Math.hypot(quarterTurn.x, quarterTurn.y)).toBeGreaterThan(Math.hypot(initial.x, initial.y));
    tick(1500);
    const halfTurn = centerPosition();
    expect(halfTurn.x).toBeLessThan(0);
    const beforeZoom = Math.hypot(halfTurn.x, halfTurn.y);
    for (let index = 0; index < 4; index++) fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }));
    const afterZoom = centerPosition();
    expect(Math.hypot(afterZoom.x, afterZoom.y)).toBeCloseTo(beforeZoom * .25, 8);
    tick(3000);
    const fullTurn = centerPosition();
    expect(fullTurn.x).toBeGreaterThan(0);
    expect(Math.hypot(fullTurn.x, fullTurn.y)).toBeGreaterThan(Math.hypot(afterZoom.x, afterZoom.y));
    tick(6100);
    const endpoint = centerPosition();
    expect(Math.hypot(endpoint.x, endpoint.y)).toBeGreaterThan(Math.hypot(300, 260) + 20);
    expect(nextFrame).toBeUndefined();
    expect(screen.getByText(/Speed too high/)).toHaveTextContent(/outward spiral/);
  });

  it('unlocks Earth LEO, GPS, geosynchronous and selected-planet stages in order and celebrates five distinct successes', () => {
    const onComplete = vi.fn();
    render(<SatelliteOrbitGame completed={[]} onComplete={onComplete} />); start();
    for (let round = 0; round < 5; round++) {
      expect(screen.getByLabelText('Calculator orbital radius')).toHaveValue('');
      expect(screen.getByRole('button', { name: 'Calculate Speed' })).toBeDisabled();
      fireEvent.change(screen.getByLabelText('Calculator orbital radius'), { target: { value: String(getOrbitalChallenge(round)!.orbitalRadius / 1000) } });
      expect(screen.getByRole('button', { name: 'Calculate Speed' })).toBeEnabled();
      if (round < 3) expect(screen.queryByLabelText('Challenge planet')).not.toBeInTheDocument();
      else expect(screen.getByLabelText('Challenge planet').querySelectorAll('option')).toHaveLength(7);
      submit(round); revolution(round * 7000);
      expect(onComplete).toHaveBeenCalledTimes(round + 1);
      expect(onComplete).toHaveBeenLastCalledWith(round);
      if (round < 4) fireEvent.click(screen.getByRole('button', { name: 'Next Challenge' }));
    }
    expect(screen.getByRole('heading', { name: 'Orbital Challenge complete!' })).toBeVisible();
  });

  it('blocks infeasible final orbits and resets stale results, inputs and images when a different planet is selected', () => {
    const onPlanetChange = vi.fn();
    render(<SatelliteOrbitGame completed={[0, 1, 2, 3]} onComplete={vi.fn()} onPlanetChange={onPlanetChange} />); start();
    for (const id of ['mercury', 'venus', 'saturn'] as const) {
      fireEvent.change(screen.getByLabelText('Challenge planet'), { target: { value: id } });
      expect(screen.getByText(new RegExp(`No viable synchronous orbit for ${planets[id].name}`))).toBeVisible();
      expect(screen.queryByRole('button', { name: 'Launch / Check Orbit' })).not.toBeInTheDocument();
      expect(screen.queryByTestId('orbital-target-circle')).not.toBeInTheDocument();
    }
    fireEvent.change(screen.getByLabelText('Challenge planet'), { target: { value: 'jupiter' } });
    expect(onPlanetChange).toHaveBeenLastCalledWith('jupiter');
    expect(screen.getByTestId('orbital-planet-image').getAttribute('href')).toContain('jupiter');
    expect(answerInput()).toHaveValue(null);
    expect(screen.queryByLabelText('Calculated speed in meters per second')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Calculator planet mass (kg)')).toHaveValue(planets.jupiter.mass.toExponential(5));
    expect(screen.getByText(/Sidereal rotation period/)).toBeVisible();
    expect(screen.getByLabelText('Calculator orbital radius')).toHaveValue('');
    fireEvent.change(screen.getByLabelText('Calculator orbital radius'), { target: { value: String(getOrbitalChallenge(4, 'jupiter')!.orbitalRadius / 1000) } });
    expect(screen.getByRole('button', { name: 'Calculate Speed' })).toBeEnabled();
    fireEvent.change(screen.getByLabelText('Challenge planet'), { target: { value: 'neptune' } });
    expect(screen.getByLabelText('Calculator orbital radius')).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Calculate Speed' })).toBeDisabled();
  });

  it('pauses hidden playback with no offscreen credit and never reawards persisted completed stages', () => {
    const onComplete = vi.fn();
    const { rerender, unmount } = render(<SatelliteOrbitGame completed={[]} onComplete={onComplete} />); start(); submit(0);
    tick(0); tick(3000);
    rerender(<SatelliteOrbitGame completed={[]} onComplete={onComplete} active={false} />);
    const timer = screen.getByRole('timer').textContent;
    tick(20000);
    expect(screen.getByRole('timer')).toHaveTextContent(timer!);
    expect(onComplete).not.toHaveBeenCalled();
    rerender(<SatelliteOrbitGame completed={[]} onComplete={onComplete} active />);
    tick(30000); tick(33100);
    expect(onComplete).toHaveBeenCalledExactlyOnceWith(0);
    unmount();
    render(<SatelliteOrbitGame completed={[0, 1, 2, 3, 4]} onComplete={onComplete} />); start(); submit(0); revolution(40000);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
