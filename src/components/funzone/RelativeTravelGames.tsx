import { useEffect, useRef, useState } from 'react';
import { MathBlock } from '../MathBlock';
import { landingPrediction, riverChallenges, skyChallenges, trackPrediction, travelAttempt, type TravelAttempt, type TravelKind } from '../../physics/relativeTravelGames';

type Props = { onSuccess: () => void; onFailure?: () => void };
const n = (value: number) => Math.abs(value) < 0.05 ? '0.0' : value.toFixed(1);
export function RiverRescue(props: Props) { return <TravelGame kind="river" {...props} />; }
export function SkyDelivery(props: Props) { return <TravelGame kind="sky" {...props} />; }

function TravelGame({ kind, onSuccess, onFailure }: Props & { kind: TravelKind }) {
  const river = kind === 'river';
  const challenges = river ? riverChallenges : skyChallenges;
  const [started, setStarted] = useState(false);
  const [round, setRound] = useState(0);
  const challenge = challenges[round];
  const [heading, setHeading] = useState(0);
  const [speed, setSpeed] = useState(challenge.speed);
  const [prediction, setPrediction] = useState('');
  const [attemptPrediction, setAttemptPrediction] = useState('');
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
  const adjustable = river || round >= 2;
  const title = river ? 'River Rescue' : 'Sky Delivery';
  const prefix = river ? 'River Rescue' : 'Sky Delivery';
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
    setAttemptPrediction(prediction);
    setAttempt(current);
    setFraction(0);
    setRunning(true);
  };
  const replay = () => { setFraction(0); setRunning(true); };
  const next = () => {
    const nextRound = round + 1;
    setRunning(false);
    setRound(nextRound); setSpeed(challenges[nextRound].speed); setHeading(0);
    setPrediction(''); setHint(false); setAttempt(null); setFraction(0); setRescued(false); awarded.current = false;
  };
  const clearAttempt = () => { setAttempt(null); setFraction(0); };
  const landX = attempt?.reachesLine ? attempt.landingX : 0;
  const span = Math.max(challenge.distance * 240 / 220, river ? 100 : 320, Math.abs(challenge.targetX) + challenge.tolerance + 35, Math.abs(landX) + 20);
  const sx = (x: number) => 300 + x * 240 / span;
  const sy = (y: number) => 280 - y * 240 / span;
  const targetLine = sy(challenge.distance);
  const px = attempt ? sx(landX * fraction) : 300;
  const py = attempt ? sy(challenge.distance * fraction) : 280;
  const arrowScale = river ? 7 : 0.6;
  const direction = (x: number, y: number) => Math.atan2(x, y) * 180 / Math.PI;
  const arrow = (x: number, y: number, color: string, label: string, slot: number) => <g>
    <line x1="65" y1="255" x2={65 + x * arrowScale} y2={255 - y * arrowScale} stroke={color} strokeWidth="4" markerEnd={`url(#${kind}-travel-arrow)`} />
    <text x="15" y={314 + slot * 18} fill={color}>{label}: ({n(x)}, {n(y)}) {units}</text>
  </g>;
  const actualPrediction = river ? landingPrediction(shown, challenge.targetX, challenge.tolerance) : trackPrediction(shown);
  return <section className="rm-game" aria-label={title}>
    <h3>{title}</h3>
    <p>{river ? 'Rescue five campers by steering across the current. Adjust your speed and heading, predict your landing, then launch. Positive x is downstream (east); positive y is across the river (north).' : 'Deliver supplies to five checkpoints. Choose a heading, predict your ground track, then take off. Airspeed becomes adjustable in challenge 3. East is +x and north is +y.'} Heading is measured east of north: negative angles point west.</p>
    <MathBlock block expression={river ? String.raw`\vec v_{B/S}=\vec v_{B/W}+\vec v_{W/S}` : String.raw`\vec v_{P/G}=\vec v_{P/A}+\vec v_{A/G}`} />
    <p>{river ? 'B = boat, W = water, S = shore.' : 'P = plane, A = air, G = ground.'} All displayed velocity pairs are (east, north).</p>
    {!started ? <button type="button" onClick={() => setStarted(true)}>Start</button> : <>
      <p className="rm-progress" aria-live="polite">{river ? 'Campers rescued' : 'Supplies delivered'}: {round + Number(rescued)} / 5 · Challenge {round + 1}</p>
      <p>{river ? 'Current relative to shore' : 'Wind relative to ground'}: ({n(challenge.windX)}, {n(challenge.windY)}) {units}. Target center: x = {n(challenge.targetX)} m, y = {challenge.distance} m; tolerance ±{challenge.tolerance} m.</p>
      <div className="rm-controls">
        <label>{river ? 'Boat' : 'Plane'} heading: {heading}°<input aria-label={`${prefix} heading`} type="range" min="-70" max="70" step="1" value={heading} disabled={running || rescued} onChange={event => { setHeading(Number(event.target.value)); clearAttempt(); }} /></label>
        <label>{river ? 'Boat speed relative to water' : 'Plane airspeed'}: {speed} {units}<input aria-label={river ? 'Boat speed relative to water' : 'Plane airspeed'} type="range" min={river ? 3 : 50} max={river ? 10 : 110} step="1" value={speed} disabled={!adjustable || running || rescued} onChange={event => { setSpeed(Number(event.target.value)); clearAttempt(); }} /></label>
        <label>{river ? 'Predict your landing' : 'Predict your ground-track direction'}<select aria-label={river ? 'Predict your landing' : 'Predict your ground-track direction'} value={prediction} disabled={running || rescued} onChange={event => setPrediction(event.target.value)}>
          <option value="">Choose a prediction</option>
          {river ? <><option value="upstream">Upstream of the rescue zone</option><option value="inside">Inside the rescue zone</option><option value="downstream">Downstream of the rescue zone</option></> : <><option value="west">West of north</option><option value="north">Due north</option><option value="east">East of north</option></>}
        </select></label>
        <button type="button" disabled={running || rescued || !prediction} onClick={launch}>{river ? 'Launch' : 'Take Off'}</button>
        <button type="button" disabled={running} onClick={() => setHint(!hint)}>{hint ? 'Hide hint' : 'Show hint'}</button>
        {attempt && <button type="button" disabled={running} onClick={replay}>Replay</button>}
        {rescued && !won && <button type="button" disabled={running} onClick={next}>Next Challenge</button>}
      </div>
      {hint && <p className="rm-feedback">Use the ground velocity to find the path: x at the target line = vₓ × distance / vᵧ. Try heading {challenge.solutionHeading}° at {challenge.speed} {units}, then compare the two component vectors.</p>}
      <svg className="rm-scene" viewBox="0 0 600 365" role="img" aria-label={`${title}: north is up and east is right; ${running ? 'attempt in motion' : 'ground path and component velocities'}`}>
        <defs><marker id={`${kind}-travel-arrow`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10Z" fill="context-stroke" /></marker></defs>
        <rect x="5" y="10" width="590" height="285" rx="15" fill={river ? '#dff4ff' : '#e5f4df'} />
        <path d={`M10 ${targetLine}H590 M10 280H590`} stroke={river ? '#6e996e' : '#8796a5'} strokeWidth="9" />
        <text x="460" y="35" fill="#24364b">N ↑ · E →</text>
        <line x1={sx(challenge.targetX - challenge.tolerance)} y1={targetLine} x2={sx(challenge.targetX + challenge.tolerance)} y2={targetLine} stroke="#15803d" strokeWidth="16" />
        <text x={sx(challenge.targetX)} y={targetLine - 13} textAnchor="middle" fill="#14532d">{river ? 'Rescue zone' : 'Checkpoint'}</text>
        {attempt && <path d={`M300 280L${px} ${py}`} stroke="#7c3aed" strokeWidth="3" fill="none" strokeDasharray="7 4" />}
        {attempt && fraction === 1 && <circle cx={sx(landX)} cy={targetLine} r="8" fill={attempt.success ? '#15803d' : '#dc2626'} />}
        <g transform={`translate(${px} ${py}) rotate(${attempt ? direction(attempt.groundX, attempt.groundY) : heading})`}>
          <path d={river ? 'M0 -15 Q12 -4 8 13 L-8 13 Q-12 -4 0 -15' : 'M0 -18 L5 -3 L19 7 L19 11 L4 7 L4 16 L9 20 L-9 20 L-4 16 L-4 7 L-19 11 L-19 7 L-5 -3Z'} fill={river ? '#1d4ed8' : '#b45309'} stroke="#172554" strokeWidth="1.5" />
        </g>
        {!river && <line x1={px} y1={py} x2={px + Math.sin(heading * Math.PI / 180) * 35} y2={py - Math.cos(heading * Math.PI / 180) * 35} stroke="#b45309" strokeWidth="2" strokeDasharray="3 2" />}
        {arrow(shown.vehicleX, shown.vehicleY, '#1d4ed8', river ? 'Boat / water' : 'Plane / air', 0)}
        {arrow(challenge.windX, challenge.windY, '#b45309', river ? 'Current / shore' : 'Wind / ground', 1)}
        {(hint || (attempt && !running)) && arrow(shown.groundX, shown.groundY, '#7c3aed', river ? 'Boat / shore' : 'Plane / ground', 2)}
        <text x="390" y="240" fill="#24364b">{river ? 'Rescue station' : 'Supply depot'}</text>
        {Array.from({ length: round + Number(rescued) }, (_, index) => <g key={index} transform={`translate(${390 + index * 33} 270)`} className={won ? 'rm-celebrate' : undefined}>
          {river ? <><circle cy="-12" r="5" fill="#b45309" /><path d="M0 -6V10 M0 0L-8 -8 M0 0L8 -8 M0 10L-6 17 M0 10L6 17" stroke="#166534" strokeWidth="3" /></> : <rect width="24" height="20" fill="#b45309" stroke="#78350f" />}
          {won && <animateTransform attributeName="transform" type="translate" values={`${390 + index * 33} 270;${390 + index * 33} 261;${390 + index * 33} 270`} dur="0.8s" repeatCount="indefinite" />}
        </g>)}
      </svg>
      <div className="rm-velocity-list" aria-label="Velocity components">
        <p>{river ? 'Boat relative to water' : 'Plane relative to air'}: ({n(shown.vehicleX)}, {n(shown.vehicleY)}) m/s.</p>
        <p>{river ? 'Water relative to shore' : 'Air relative to ground'}: ({n(challenge.windX)}, {n(challenge.windY)}) m/s.</p>
        {(hint || (attempt && !running)) && <p>{river ? 'Boat relative to shore' : 'Plane relative to ground'}: ({n(shown.groundX)}, {n(shown.groundY)}) m/s.</p>}
      </div>
      {!river && <p>The orange dashed line shows heading through air. The purple path shows travel over ground; wind can make them differ.</p>}
      {attempt && !running && <div className="rm-feedback" role="status">
        <p>{attempt.success ? river ? 'Rescue successful!' : 'Delivery successful!' : 'You missed the target. Adjust your heading or speed and try again.'} You crossed at x = {n(attempt.landingX)} m after {n(attempt.time)} s.</p>
        {!attempt.success && <p>The crossing is {n(Math.abs(attempt.landingX - challenge.targetX))} m {attempt.landingX > challenge.targetX ? 'east (right)' : 'west (left)'} of the target center. Steer {attempt.landingX > challenge.targetX ? 'farther west' : 'farther east'} to compensate for the {river ? 'current' : 'wind'}.</p>}
        <p>East velocity: {n(attempt.vehicleX)} + {n(challenge.windX)} = {n(attempt.groundX)} {units}; north velocity: {n(attempt.vehicleY)} + {n(challenge.windY)} = {n(attempt.groundY)} {units}. {attemptPrediction === actualPrediction ? 'Your prediction matched the motion.' : `Compare your prediction with the actual ${river ? 'landing' : 'ground track'}: ${actualPrediction}.`}</p>
        <MathBlock block expression={String.raw`\vec v_{${river ? 'B/S' : 'P/G'}}=\begin{pmatrix}${n(attempt.vehicleX)}\\${n(attempt.vehicleY)}\end{pmatrix}+\begin{pmatrix}${n(challenge.windX)}\\${n(challenge.windY)}\end{pmatrix}=\begin{pmatrix}${n(attempt.groundX)}\\${n(attempt.groundY)}\end{pmatrix}\;\mathrm{m/s}`} />
      </div>}
      {won && <div className="rm-celebration" role="status"><h4>{river ? 'All five campers are safe!' : 'Five deliveries — the town is celebrating!'}</h4><p>{river ? 'The rescue station is celebrating your careful navigation.' : 'Your supplies have filled the depot. Watch the victory flyover!'}</p>{!river && <svg viewBox="0 0 600 55" role="img" aria-label="Celebration plane flyover"><text y="35" fontSize="32">✈<animate attributeName="x" from="-40" to="640" dur="4s" repeatCount="indefinite" /></text></svg>}</div>}
    </>}
  </section>;
}
