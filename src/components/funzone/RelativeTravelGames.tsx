import { useEffect, useRef, useState } from 'react';
import { MathBlock } from '../MathBlock';
import { riverChallenges, travelAttempt, type TravelAttempt } from '../../physics/relativeTravelGames';

type Props = { onSuccess: () => void; onFailure?: () => void };
const n = (value: number) => Math.abs(value) < 0.05 ? '0.0' : value.toFixed(1);
export function RiverRescue({ onSuccess, onFailure }: Props) {
  const challenges = riverChallenges;
  const [started, setStarted] = useState(false);
  const [round, setRound] = useState(0);
  const challenge = challenges[round];
  const [heading, setHeading] = useState(0);
  const [speed, setSpeed] = useState(challenge.speed);
  const [hint, setHint] = useState(false);
  const [attempt, setAttempt] = useState<TravelAttempt | null>(null);
  const [running, setRunning] = useState(false);
  const [fraction, setFraction] = useState(0);
  const [rescued, setRescued] = useState(false);
  const awarded = useRef(false);
  const evaluated = useRef(false);
  const failureCallback = useRef(onFailure);
  failureCallback.current = onFailure;
  const callback = useRef(onSuccess);
  callback.current = onSuccess;
  const won = rescued && round === 4;
  const units = 'm/s';
  const current = travelAttempt(challenge, heading, speed);
  const shown = attempt ?? current;
  const title = 'River Rescue';
  useEffect(() => {
    if (!running || !attempt) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / 2200);
      setFraction(progress);
      if (progress < 1) frame = requestAnimationFrame(tick);
      else {
        setRunning(false);
        if (!attempt.success && !evaluated.current) failureCallback.current?.();
        evaluated.current = true;
        if (attempt.success && !awarded.current) {
          awarded.current = true;
          setRescued(true);
          callback.current();
        }
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, attempt]);
  const launch = () => {
    evaluated.current = false;
    setAttempt(current);
    setFraction(0);
    setRunning(true);
  };
  const replay = () => { setFraction(0); setRunning(true); };
  const next = () => {
    const nextRound = round + 1;
    setRunning(false);
    setRound(nextRound); setSpeed(challenges[nextRound].speed); setHeading(0);
    setHint(false); setAttempt(null); setFraction(0); setRescued(false); awarded.current = false;
  };
  const clearAttempt = () => { setAttempt(null); setFraction(0); };
  const landX = attempt?.reachesLine ? attempt.landingX : 0;
  const span = Math.max(challenge.distance * 240 / 220, 100, Math.abs(challenge.targetX) + challenge.tolerance + 35, Math.abs(landX) + 20);
  const sx = (x: number) => 300 + x * 240 / span;
  const sy = (y: number) => 280 - y * 240 / span;
  const targetLine = sy(challenge.distance);
  const px = attempt ? sx(landX * fraction) : 300;
  const py = attempt ? sy(challenge.distance * fraction) : 280;
  const arrowScale = 7;
  const direction = (x: number, y: number) => Math.atan2(x, y) * 180 / Math.PI;
  const arrow = (x: number, y: number, color: string, label: string, slot: number) => <g>
    <line x1="65" y1="255" x2={65 + x * arrowScale} y2={255 - y * arrowScale} stroke={color} strokeWidth="4" markerEnd="url(#river-travel-arrow)" />
    <text x="15" y={314 + slot * 18} fill={color}>{label}: ({n(x)}, {n(y)}) {units}</text>
  </g>;
  return <section className="rm-game" aria-label={title}>
    <h3>{title}</h3>
    <p>Rescue five campers by steering across the current. Adjust your speed and heading, then launch. Positive x is downstream (east); positive y is across the river (north). Heading is measured east of north: negative angles point west.</p>
    <MathBlock block expression={String.raw`\vec v_{B/S}=\vec v_{B/W}+\vec v_{W/S}`} />
    <p>B = boat, W = water, S = shore. All displayed velocity pairs are (east, north).</p>
    {!started ? <button type="button" onClick={() => setStarted(true)}>Start</button> : <>
      <p className="rm-progress" aria-live="polite">Campers rescued: {round + Number(rescued)} / 5 · Challenge {round + 1}</p>
      <p>Current relative to shore: ({n(challenge.windX)}, {n(challenge.windY)}) {units}. Target center: x = {n(challenge.targetX)} m, y = {challenge.distance} m; tolerance ±{challenge.tolerance} m.</p>
      <div className="rm-controls">
        <label>Boat heading: {heading}°<input aria-label="River Rescue heading" type="range" min="-70" max="70" step="1" value={heading} disabled={running || rescued} onChange={event => { setHeading(Number(event.target.value)); clearAttempt(); }} /></label>
        <label>Boat speed relative to water: {speed} {units}<input aria-label="Boat speed relative to water" type="range" min="3" max="10" step="1" value={speed} disabled={running || rescued} onChange={event => { setSpeed(Number(event.target.value)); clearAttempt(); }} /></label>
        <button type="button" disabled={running || rescued} onClick={launch}>Launch</button>
        <button type="button" disabled={running} onClick={() => setHint(!hint)}>{hint ? 'Hide hint' : 'Show hint'}</button>
        {attempt && <button type="button" disabled={running} onClick={replay}>Replay</button>}
        {rescued && !won && <button type="button" disabled={running} onClick={next}>Next Challenge</button>}
      </div>
      {hint && <p className="rm-feedback">Use the ground velocity to find the path: x at the target line = vₓ × distance / vᵧ. Try heading {challenge.solutionHeading}° at {challenge.speed} {units}, then compare the two component vectors.</p>}
      <svg className="rm-scene" viewBox="0 0 600 365" role="img" aria-label={`${title}: north is up and east is right; ${running ? 'attempt in motion' : 'ground path and component velocities'}`}>
        <defs><marker id="river-travel-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10Z" fill="context-stroke" /></marker></defs>
        <rect x="5" y="10" width="590" height="285" rx="15" fill="#dff4ff" />
        <path d={`M10 ${targetLine}H590 M10 280H590`} stroke="#6e996e" strokeWidth="9" />
        <text x="460" y="35" fill="#24364b">N ↑ · E →</text>
        <line x1={sx(challenge.targetX - challenge.tolerance)} y1={targetLine} x2={sx(challenge.targetX + challenge.tolerance)} y2={targetLine} stroke="#15803d" strokeWidth="16" />
        <text x={sx(challenge.targetX)} y={targetLine - 13} textAnchor="middle" fill="#14532d">Rescue zone</text>
        {attempt && <path d={`M300 280L${px} ${py}`} stroke="#7c3aed" strokeWidth="3" fill="none" strokeDasharray="7 4" />}
        {attempt && fraction === 1 && <circle cx={sx(landX)} cy={targetLine} r="8" fill={attempt.success ? '#15803d' : '#dc2626'} />}
        <g transform={`translate(${px} ${py}) rotate(${attempt ? direction(attempt.groundX, attempt.groundY) : heading})`}>
          <path d="M0 -15 Q12 -4 8 13 L-8 13 Q-12 -4 0 -15" fill="#1d4ed8" stroke="#172554" strokeWidth="1.5" />
        </g>
        {arrow(shown.vehicleX, shown.vehicleY, '#1d4ed8', 'Boat / water', 0)}
        {arrow(challenge.windX, challenge.windY, '#b45309', 'Current / shore', 1)}
        {(hint || (attempt && !running)) && arrow(shown.groundX, shown.groundY, '#7c3aed', 'Boat / shore', 2)}
        <text x="390" y="240" fill="#24364b">Rescue station</text>
        {Array.from({ length: round + Number(rescued) }, (_, index) => <g key={index} transform={`translate(${390 + index * 33} 270)`} className={won ? 'rm-celebrate' : undefined}>
          <circle cy="-12" r="5" fill="#b45309" /><path d="M0 -6V10 M0 0L-8 -8 M0 0L8 -8 M0 10L-6 17 M0 10L6 17" stroke="#166534" strokeWidth="3" />
          {won && <animateTransform attributeName="transform" type="translate" values={`${390 + index * 33} 270;${390 + index * 33} 261;${390 + index * 33} 270`} dur="0.8s" repeatCount="indefinite" />}
        </g>)}
      </svg>
      <div className="rm-velocity-list" aria-label="Velocity components">
        <p>Boat relative to water: ({n(shown.vehicleX)}, {n(shown.vehicleY)}) m/s.</p>
        <p>Water relative to shore: ({n(challenge.windX)}, {n(challenge.windY)}) m/s.</p>
        {(hint || (attempt && !running)) && <p>Boat relative to shore: ({n(shown.groundX)}, {n(shown.groundY)}) m/s.</p>}
      </div>
      {attempt && !running && <div className="rm-feedback" role="status">
        <p>{attempt.success ? 'Rescue successful!' : 'You missed the target. Adjust your heading or speed and try again.'} You crossed at x = {n(attempt.landingX)} m after {n(attempt.time)} s.</p>
        {!attempt.success && <p>The crossing is {n(Math.abs(attempt.landingX - challenge.targetX))} m {attempt.landingX > challenge.targetX ? 'east (right)' : 'west (left)'} of the target center. Steer {attempt.landingX > challenge.targetX ? 'farther west' : 'farther east'} to compensate for the current.</p>}
        <p>East velocity: {n(attempt.vehicleX)} + {n(challenge.windX)} = {n(attempt.groundX)} {units}; north velocity: {n(attempt.vehicleY)} + {n(challenge.windY)} = {n(attempt.groundY)} {units}.</p>
        <MathBlock block expression={String.raw`\vec v_{B/S}=\begin{pmatrix}${n(attempt.vehicleX)}\\${n(attempt.vehicleY)}\end{pmatrix}+\begin{pmatrix}${n(challenge.windX)}\\${n(challenge.windY)}\end{pmatrix}=\begin{pmatrix}${n(attempt.groundX)}\\${n(attempt.groundY)}\end{pmatrix}\;\mathrm{m/s}`} />
      </div>}
      {won && <div className="rm-celebration" role="status"><h4>All five campers are safe!</h4><p>The rescue station is celebrating your careful navigation.</p></div>}
    </>}
  </section>;
}
