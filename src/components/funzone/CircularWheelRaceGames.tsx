import { useId, useRef, useState } from 'react';
import { MathBlock } from '../MathBlock';
import { useCircularPlayback, type CircularGameProps } from './CircularGameShared';
import { racewayAttempt, racewayChallenges, racewayPosition, racewaySpeedRange, wheelChallenges, wheelMeasurements, wheelSolution, wheelSuccess, type WheelSettings } from '../../physics/circularWheelRaceGames';

const n = (value: number) => Number(value.toFixed(3)).toString();
const firstIncomplete = (completed: readonly number[]) => [0, 1, 2, 3, 4].find(round => !completed.includes(round)) ?? 0;
function Celebration({ count, race = false }: { count: number; race?: boolean }) {
  return <div className={count === 5 ? 'cm-celebration rm-celebration' : 'cm-badges'} aria-label={`${count} of 5 ${race ? 'track badges' : 'carnival sections'}`}>
    <svg viewBox="0 0 300 75" width="300" style={{ maxWidth: '100%', height: 'auto' }} role="img" aria-label={race ? 'Championship badges' : 'Carnival lights'}>
      {[0, 1, 2, 3, 4].map(index => <g key={index} transform={`translate(${30 + index * 60} 35)`} className={count === 5 ? 'cm-celebrant' : undefined} opacity={index < count ? 1 : .2}>
        {race ? <><path d="M-15-18H15V0Q15 15 0 15Q-15 15-15 0Z M-15-12H-23V-4Q-23 4-14 5 M15-12H23V-4Q23 4 14 5 M0 15V25M-10 25H10" fill="#fbbf24" stroke="#a16207" strokeWidth="3" /></> : <><path d="M-23 20V-8L0-25L23-8V20Z" fill="#c4b5fd" stroke="#7c3aed" /><circle r="12" fill="#fbbf24" /><path d="M-28 25H28" stroke="#f59e0b" strokeWidth="4" /></>}
      </g>)}
    </svg>
    {count === 5 && <p role="status">{race ? '🏆 Five track badges! You are the Raceway Curve Master!' : '🎆 Five sections illuminated! The whole carnival is celebrating!'}</p>}
  </div>;
}

export function CarnivalWheelGame({ completed, onComplete, active = true }: CircularGameProps) {
  const [round, setRound] = useState(() => firstIncomplete(completed));
  const challenge = wheelChallenges[round];
  const [started, setStarted] = useState(false);
  const [settings, setSettings] = useState<WheelSettings>({ radius: challenge.radius, omega: .4 });
  const [attempt, setAttempt] = useState<WheelSettings | null>(null);
  const [playing, setPlaying] = useState(false);
  const [run, setRun] = useState(0);
  const [finished, setFinished] = useState(false);
  const [hint, setHint] = useState(false);
  const replaying = useRef(false);
  const awarded = useRef(new Set(completed));
  const fraction = useCircularPlayback({ playing, run, active, durationMs: 4500, onFinish: () => {
    setPlaying(false); setFinished(true);
    if (attempt && wheelSuccess(challenge, attempt) && !replaying.current && !awarded.current.has(round)) {
      awarded.current.add(round); onComplete(round);
    }
  } });
  const shown = attempt ?? { radius: Number.isFinite(settings.radius) && settings.radius > 0 ? settings.radius : 2, omega: Number.isFinite(settings.omega) && settings.omega > 0 ? settings.omega : .1 };
  const seconds = attempt ? fraction * challenge.duration : 0;
  const measured = wheelMeasurements(shown, seconds);
  const success = !!attempt && wheelSuccess(challenge, attempt);
  const valid = settings.radius >= 2 && settings.radius <= 12 && settings.omega >= .1 && settings.omega <= 2.5;
  const begin = (replay = false) => {
    replaying.current = replay;
    if (!replay) setAttempt({ ...settings });
    setFinished(false); setRun(value => value + 1); setPlaying(true);
  };
  const retry = () => { setAttempt(null); setFinished(false); };
  const next = () => {
    const index = [1, 2, 3, 4, 5].map(offset => (round + offset) % 5).find(candidate => !completed.includes(candidate)) ?? (round + 1) % 5;
    setRound(index); setSettings({ radius: wheelChallenges[index].radius, omega: .4 }); setAttempt(null); setFinished(false); setHint(false);
  };
  const solution = wheelSolution(challenge);
  const update = (value: Partial<WheelSettings>) => { setSettings(current => ({ ...current, ...value })); setAttempt(null); setFinished(false); };
  return <section className="rm-game cm-game" aria-label="Carnival Wheel Commander game">
    <h3>Carnival Wheel Commander</h3>
    <p>Configure five Ferris wheel rides. Calculate without a time limit, adjust only the permitted settings, then Run. Passenger cars remain upright while the wheel turns at constant angular speed. Retry freely; each distinct successful specification lights one section.</p>
    <MathBlock block expression={String.raw`\begin{gathered}T=\frac{2\pi}{\omega},\quad f=\frac{1}{T}\\v=\omega r,\quad \mathrm{rpm}=\frac{60\omega}{2\pi}\end{gathered}`} />
    <p>T is period in seconds, f is frequency in Hz, ω is angular speed in rad/s, r is radius in metres (not diameter), and v is tangential speed in m/s.</p>
    <Celebration count={completed.length} />
    {!started ? <button type="button" onClick={() => setStarted(true)}>Start</button> : <>
      <p><strong>Challenge {round + 1} of 5:</strong> {challenge.instruction}</p>
      <p>Run duration: {challenge.duration} simulated s in 4.5 playback s ({n(challenge.duration / 4.5)}× speed). Tolerances: ±0.15 s for period, ±0.05 revolution or m/s, and ±0.1 rpm where applicable.</p>
      <div className="rm-controls">
        {challenge.control === 'both' ? <label>Wheel radius (m)<input aria-label="Wheel radius" type="number" min="2" max="12" step="0.001" value={settings.radius} disabled={playing} onChange={event => update({ radius: Number(event.target.value) })} /></label> : <p>Fixed wheel radius: {challenge.radius} m; diameter: {challenge.radius * 2} m.</p>}
        <label>{challenge.control === 'rpm' ? 'Rotation rate (rpm)' : 'Angular speed (rad/s)'}<input aria-label={challenge.control === 'rpm' ? 'Wheel rotation rate' : 'Wheel angular speed'} type="number" min={challenge.control === 'rpm' ? 1 : .1} max={challenge.control === 'rpm' ? 23 : 2.5} step="0.001" value={challenge.control === 'rpm' ? Number((settings.omega * 60 / (2 * Math.PI)).toFixed(3)) : settings.omega} disabled={playing} onChange={event => update({ omega: Number(event.target.value) * (challenge.control === 'rpm' ? 2 * Math.PI / 60 : 1) })} /></label>
      </div>
      <p>Selected: r = {n(settings.radius)} m, ω = {n(settings.omega)} rad/s, rotation rate = {n(settings.omega * 60 / (2 * Math.PI))} rpm.</p>
      <svg className="rm-scene cm-wheel-scene" viewBox="0 0 500 330" role="img" aria-label="Ferris wheel with upright passenger cars; highlighted car is gold">
        <path d="M190 315L250 155L310 315" fill="none" stroke="#64748b" strokeWidth="8" />
        <circle cx="250" cy="150" r="105" fill="#f5f3ff" stroke="#7c3aed" strokeWidth="4" />
        {Array.from({ length: 8 }, (_, index) => {
          const angle = measured.angle + index * Math.PI / 4;
          const x = 250 + 105 * Math.cos(angle); const y = 150 - 105 * Math.sin(angle);
          return <g key={index}><line x1="250" y1="150" x2={x} y2={y} stroke="#a78bfa" strokeWidth="2" /><g data-testid={`wheel-car-${index}`} transform={`translate(${x} ${y})`}><path d="M-13-2H13V16H-13Z" fill={index === 0 ? '#fbbf24' : '#38bdf8'} stroke="#334155" strokeWidth="2" /><circle cy="-5" r="5" fill="#78350f" /></g></g>;
        })}
        <circle cx="250" cy="150" r="8" fill="#7c3aed" /><text x="15" y="25">Counterclockwise ↺ · cars stay upright</text>
      </svg>
      <p role="timer" aria-label="Wheel simulation timer">Simulation time: {n(seconds)} s. Revolutions: {n(measured.revolutions)} ({Math.floor(measured.revolutions + 1e-8)} full).</p>
      <div className="rm-controls"><button type="button" disabled={playing || !valid} onClick={() => begin()}>Run</button><button type="button" disabled={playing || !attempt} onClick={() => begin(true)}>Replay</button><button type="button" disabled={playing || !attempt} onClick={retry}>Retry</button><button type="button" onClick={() => setHint(value => !value)}>{hint ? 'Hide hint' : 'Calculation hint'}</button>{completed.includes(round) && completed.length < 5 && <button type="button" disabled={playing} onClick={next}>Next Challenge</button>}</div>
      {hint && <p className="rm-feedback">A working setting is radius {n(solution.radius)} m and angular speed {n(solution.omega)} rad/s ({n(solution.omega * 60 / (2 * Math.PI))} rpm). Convert one revolution to 2π radians.</p>}
      {finished && <div className="rm-feedback" role="status"><p>{success ? 'Ride specification met!' : 'The measured ride misses the specification. Adjust the permitted settings and retry.'} {replaying.current ? 'Replay does not award progress.' : ''}</p><p>At constant ω = {n(shown.omega)} rad/s and r = {n(shown.radius)} m: T = 2π/ω = {n(measured.period)} s, f = {n(measured.frequency)} Hz, v = ωr = {n(measured.speed)} m/s. In {challenge.duration} s, N = ωt/(2π) = {n(measured.revolutions)} revolutions; rotation rate = {n(measured.rpm)} rpm.</p></div>}
    </>}
  </section>;
}

export function RacewayCurveGame({ completed, onComplete, active = true }: CircularGameProps) {
  const [round, setRound] = useState(() => firstIncomplete(completed));
  const challenge = racewayChallenges[round];
  const [started, setStarted] = useState(false);
  const [speed, setSpeed] = useState(10);
  const [attempt, setAttempt] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [run, setRun] = useState(0);
  const [finished, setFinished] = useState(false);
  const [hint, setHint] = useState(false);
  const replaying = useRef(false);
  const awarded = useRef(new Set(completed));
  const shownSpeed = attempt ?? (Number.isFinite(speed) && speed > 0 ? speed : 1);
  const result = racewayAttempt(challenge, shownSpeed);
  const duration = result.safe ? result.lapTime : 1.5 * challenge.radius / shownSpeed;
  const fraction = useCircularPlayback({ playing, run, active, durationMs: 4500, onFinish: () => {
    setPlaying(false); setFinished(true);
    if (attempt !== null && racewayAttempt(challenge, attempt).success && !replaying.current && !awarded.current.has(round)) {
      awarded.current.add(round); onComplete(round);
    }
  } });
  const seconds = attempt !== null ? fraction * duration : 0;
  const state = racewayPosition(challenge, shownSpeed, seconds);
  const scale = 100 / challenge.radius;
  const x = 250 + state.x * scale; const y = 165 - state.y * scale;
  const range = racewaySpeedRange(challenge);
  const arrow = useId().replace(/:/g, '');
  const begin = (replay = false) => { replaying.current = replay; if (!replay) setAttempt(speed); setFinished(false); setRun(value => value + 1); setPlaying(true); };
  const next = () => { const index = [1, 2, 3, 4, 5].map(offset => (round + offset) % 5).find(candidate => !completed.includes(candidate)) ?? (round + 1) % 5; setRound(index); setSpeed(10); setAttempt(null); setFinished(false); setHint(false); };
  return <section className="rm-game cm-game" aria-label="Raceway Curve Master game">
    <h3>Raceway Curve Master</h3>
    <p>Win five track badges. Choose a speed that finishes the lap within the time limit while static friction supplies enough inward force. The setup is untimed. Race, inspect the force and time, then Retry. Too much speed sends the car along the tangent onto an idealized frictionless runoff; no outward force is added.</p>
    <MathBlock block expression={String.raw`\begin{gathered}a_c=\frac{v^2}{r},\quad F_c=\frac{mv^2}{r}\\T=\frac{2\pi r}{v}\end{gathered}`} />
    <p>r is track radius in m, m is car mass in kg, v is speed in m/s, <i>a</i><sub>c</sub> is inward acceleration in m/s², <i>F</i><sub>c</sub> is required net inward force in N, and T is lap time in s. Static friction supplies the centripetal force; it is not an additional force.</p>
    <Celebration count={completed.length} race />
    {!started ? <button type="button" onClick={() => setStarted(true)}>Start</button> : <>
      <p><strong>Track {round + 1} of 5:</strong> radius {challenge.radius} m (diameter {2 * challenge.radius} m), mass {challenge.mass} kg, maximum available static friction {challenge.maxFriction} N. Finish in at most {challenge.maxLapTime} simulated seconds.</p>
      <div className="rm-controls"><label>Car speed (m/s)<input aria-label="Raceway car speed" type="range" min="1" max="30" step=".01" value={speed} disabled={playing} onChange={event => { setSpeed(Number(event.target.value)); setAttempt(null); setFinished(false); }} /><input aria-label="Raceway car speed numerical input" type="number" min="1" max="30" step=".01" value={speed} disabled={playing} onChange={event => { setSpeed(Number(event.target.value)); setAttempt(null); setFinished(false); }} /></label></div>
      <p>Selected speed: {n(speed)} m/s. One attempt uses 4.5 playback seconds; simulation time follows the physical motion at {Number.isFinite(duration) ? n(duration / 4.5) : '—'}× speed.</p>
      <svg className="rm-scene cm-race-scene" viewBox="0 0 500 340" role="img" aria-label={attempt !== null && !result.safe ? 'Car departing along its initial tangent; no outward force' : 'Circular track with green tangential velocity and purple inward acceleration arrows'}>
        <defs><marker id={`v-${arrow}`} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#15803d" /></marker><marker id={`a-${arrow}`} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#7c3aed" /></marker></defs>
        <circle cx="250" cy="165" r="100" fill="none" stroke="#94a3b8" strokeWidth="38" /><circle cx="250" cy="165" r="100" fill="none" stroke="white" strokeDasharray="8 8" strokeWidth="2" />
        <line x1="250" y1="165" x2="350" y2="165" stroke="#64748b" strokeDasharray="4 4" /><text x="265" y="190">r = {challenge.radius} m</text>
        {attempt !== null && !result.safe && <path d={`M350 165L${x} ${y}`} stroke="#dc2626" strokeDasharray="6 4" strokeWidth="3" />}
        <g transform={`translate(${x} ${y}) rotate(${Math.atan2(-state.vy, state.vx) * 180 / Math.PI})`}><path d="M-15-8H9L17 0L9 8H-15Z" fill="#ea580c" stroke="#78350f" strokeWidth="2" /><rect x="0" y="-5" width="6" height="10" fill="#dbeafe" /></g>
        <line x1={x} y1={y} x2={x + state.vx / shownSpeed * 42} y2={y - state.vy / shownSpeed * 42} stroke="#15803d" strokeWidth="3" markerEnd={`url(#v-${arrow})`} />
        {result.safe && <line x1={x} y1={y} x2={x + state.ax / result.acceleration * 37} y2={y - state.ay / result.acceleration * 37} stroke="#7c3aed" strokeWidth="3" markerEnd={`url(#a-${arrow})`} />}
        <text x="15" y="25">Green: velocity tangent · Purple: acceleration inward</text>
      </svg>
      <p>Green arrow: tangential velocity (m/s). Purple arrow: acceleration toward the center (m/s²), shown only while the car follows the circle.</p>
      <p role="timer" aria-label="Race simulation timer">Simulation time: {n(seconds)} s. {attempt !== null && !result.safe ? 'Runoff: straight constant-velocity motion.' : `Lap progress: ${n(attempt !== null ? fraction * 100 : 0)}%.`}</p>
      <div className="rm-controls"><button type="button" disabled={playing || !Number.isFinite(speed) || speed < 1 || speed > 30} onClick={() => begin()}>Race</button><button type="button" disabled={playing || attempt === null} onClick={() => begin(true)}>Replay</button><button type="button" disabled={playing || attempt === null} onClick={() => { setAttempt(null); setFinished(false); }}>Retry</button><button type="button" onClick={() => setHint(value => !value)}>{hint ? 'Hide hint' : 'Calculation hint'}</button>{completed.includes(round) && completed.length < 5 && <button type="button" disabled={playing} onClick={next}>Next Challenge</button>}</div>
      {hint && <p className="rm-feedback">Meet both constraints: v ≥ 2πr/Tmax = {n(range.min)} m/s, and v ≤ √(Fmax r/m) = {n(range.max)} m/s. Try {n((range.min + range.max) / 2)} m/s.</p>}
      {finished && <div className="rm-feedback" role="status"><p>{result.success ? 'Safe lap completed within the target time!' : !result.safe ? 'Not enough grip: the required inward force exceeds available static friction. The car leaves tangentially; no outward force causes the departure.' : 'The car stayed on track but the lap was too slow. Increase speed within the friction limit.'} {replaying.current ? 'Replay does not award progress.' : ''}</p><p>Required inward acceleration v²/r = {n(result.acceleration)} m/s². Required force mv²/r = {n(result.force)} N versus {challenge.maxFriction} N available. Circular lap time 2πr/v = {n(result.lapTime)} s versus maximum {challenge.maxLapTime} s.{!result.safe && ' This lap time is hypothetical: the car did not complete a circular lap.'}</p></div>}
    </>}
  </section>;
}
