import { useEffect, useId, useRef, useState } from 'react';
import { MathBlock } from '../MathBlock';
import { canTransfer, dockChallenges, dockingSolution, dockState, trainChallenges, trainMeeting, trainPrediction, trainState, type MotionVector } from '../../physics/relativeTrainDockGames';

type GameProps = { onSuccess: () => void; onFailure?: () => void };
const n = (value: number) => Number(value.toFixed(2));
const signed = (value: number) => `${value > 0 ? '+' : ''}${n(value)}`;
function useRunClock(running: boolean, run: number, limit: number, onTick: (time: number) => void) {
  const tick = useRef(onTick);
  tick.current = onTick;
  useEffect(() => {
    if (!running) return;
    let id = 0;
    let start: number | undefined;
    const step = (now: number) => {
      start ??= now;
      const time = Math.min(limit, (now - start) / 250);
      tick.current(time);
      if (time < limit) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [running, run, limit]);
}
function Tokens({ count, kind }: { count: number; kind: 'packages' | 'modules' }) {
  return <div className={`rm-progress ${count === 5 ? 'rm-victory' : ''}`} aria-label={`${count} of 5 ${kind}`}><progress value={count} max={5} aria-label={`${kind} completed`} /><p>{count} / 5 {kind}</p><svg viewBox="0 0 300 70" role="img" aria-label={count === 5 ? `${kind === 'packages' ? 'Station celebration' : 'Completed research station celebration'}` : `${kind} collected`}>
    <path d="M15 58H285" stroke="#69869a" strokeWidth="3" />
    {Array.from({ length: 5 }, (_, i) => <g key={i} transform={`translate(${35 + i * 56} 32)`} className={count === 5 ? 'rm-celebrant' : ''} opacity={i < count ? 1 : .2}>{kind === 'packages' ? <><rect x="-18" y="-18" width="36" height="36" fill="#d5a34c" stroke="#785424" /><path d="M0-18V18M-18 0H18" stroke="#f6dc9e" strokeWidth="4" /></> : <><rect x="-20" y="-13" width="40" height="26" rx="7" fill="#dbe8f3" stroke="#4c678b" /><path d="M-25-22H25M-25 22H25" stroke="#6185b2" strokeWidth="9" /><circle r="6" fill="#70c9cf" /></>}</g>)}
  </svg>{count === 5 && <p role="status">{kind === 'packages' ? 'Five packages delivered! The station celebrates.' : 'Five safe dockings! Your orbital research station is complete.'} ✨</p>}</div>;
}
function Train({ x, y, velocity, label }: { x: number; y: number; velocity: number; label: string }) {
  return <g transform={`translate(${x} ${y})`} aria-label={`Train ${label}, ${signed(velocity)} m/s in selected frame`}><g transform={`scale(${velocity < 0 ? -1 : 1} 1)`}><path d="M-29-15H18L30-3V15H-29Z" fill={label === 'A' ? '#368e9e' : '#9166b1'} stroke="#334b63" strokeWidth="2" /><rect x="9" y="-10" width="9" height="9" fill="#cdeef8" /><circle cx="-17" cy="18" r="5" fill="#35475c" /><circle cx="18" cy="18" r="5" fill="#35475c" /></g><circle r="5" fill="#ffe363" stroke="#6b530e" /><text y="-25" textAnchor="middle">{label}</text></g>;
}
export function CatchTrainGame({ onSuccess, onFailure }: GameProps) {
  const [round, setRound] = useState(0);
  const challenge = trainChallenges[round];
  const [velocity, setVelocity] = useState(3);
  const [frame, setFrame] = useState<'ground' | 'A' | 'B'>('ground');
  const [prediction, setPrediction] = useState('');
  const [started, setStarted] = useState(false);
  const [running, setRunning] = useState(false);
  const [run, setRun] = useState(0);
  const [time, setTime] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [complete, setComplete] = useState(false);
  const credited = useRef(false);
  const evaluated = useRef(false);
  const replaying = useRef(false);
  const meeting = trainMeeting(challenge, velocity);
  const limit = meeting.achievable && meeting.time <= 25 ? meeting.time : 15;
  const finish = () => { setRunning(false); setFeedback(meeting.achievable && meeting.time <= 25 ? 'The simulation is paused at alignment. Select Transfer if the gold points meet inside the delivery zone.' : 'The points did not align during this run. Equal velocities keep a nonzero gap unchanged; otherwise check the sign of the relative velocity. Adjust the velocity and retry.'); if (!(meeting.achievable && meeting.time <= 25) && !evaluated.current && !replaying.current) { evaluated.current = true; onFailure?.(); } };
  useRunClock(running, run, limit, (next) => { setTime(next); if (next >= limit) finish(); });
  const state = trainState(challenge, velocity, time, frame);
  const ground = trainState(challenge, velocity, time);
  const extent = Math.max(80, Math.abs(state.xA) + 30, Math.abs(state.xB) + 30, Math.abs(state.zone) + 25);
  const x = (position: number) => 330 + position / extent * 260;
  const begin = (replay = false) => { replaying.current = replay; if (!replay) evaluated.current = false; setTime(0); setRun((v) => v + 1); setRunning(true); setFeedback(''); };
  const transfer = () => {
    setRunning(false);
    const correct = canTransfer(challenge, velocity, time);
    setFeedback(correct ? `Delivered at x = ${n((ground.xA + ground.xB) / 2)} m. Relative velocity ${signed(velocity - challenge.velocityB)} m/s closes the original ${challenge.gap} m signed gap in ${n(time)} s.` : `Transfer missed: signed gap ${n(state.separation)} m, transfer midpoint ${n((ground.xA + ground.xB) / 2)} m. Meet within 6 m of each other and inside the zone at ${challenge.zone} ± ${challenge.zoneTolerance} m. Adjust the velocity and retry.`);
    if (correct && !credited.current && !replaying.current) { credited.current = true; evaluated.current = true; setComplete(true); onSuccess(); } else if (!correct && !evaluated.current && !replaying.current) { evaluated.current = true; onFailure?.(); }
  };
  const retry = () => { setTime(0); setFeedback(''); setRunning(false); };
  const next = () => { setRunning(false); const nextRound = round + 1; setRound(nextRound); setVelocity(trainChallenges[nextRound].velocityB); setTime(0); setFeedback(''); setPrediction(''); setComplete(false); credited.current = false; };
  return <section className="rm-game" aria-label="Catch That Train! game"><h3>Catch That Train!</h3><p>Deliver five packages between gold transfer points. Predict the gap, choose train A’s ground velocity, then Run and Transfer inside the marked ground delivery zone. The simulation pauses at alignment so timing is generous. Right is positive (+).</p>
    <MathBlock expression={'\\vec v_{A/B}=\\vec v_{A/G}-\\vec v_{B/G}'} block /><p>A and B are trains; G is ground. Challenge {round + 1}: initial signed gap B − A = {challenge.gap} m; B/ground = {signed(challenge.velocityB)} m/s. Delivery zone: {challenge.zone} ± {challenge.zoneTolerance} m.</p>
    <Tokens count={round + Number(complete)} kind="packages" />
    {!started ? <button type="button" onClick={() => setStarted(true)}>Start</button> : <>
      <div className="rm-controls"><label>Train A velocity relative to ground (m/s)<input type="range" min="-8" max="8" step=".5" value={velocity} disabled={running || time > 0 || complete} onChange={(event) => setVelocity(Number(event.target.value))} /><output>{signed(velocity)} m/s</output></label><label>Ride Along<select value={frame} onChange={(event) => setFrame(event.target.value as typeof frame)}><option value="ground">Ground frame</option><option value="A">Train A frame</option><option value="B">Train B frame</option></select></label><label>Predict the initial separation<select value={prediction} disabled={running || time > 0 || complete} onChange={(event) => setPrediction(event.target.value)}><option value="">Choose a prediction</option>{['Approach', 'Separate', 'Maintain separation'].map((value) => <option key={value}>{value}</option>)}</select></label></div>
      <p>Selected frame: {frame === 'ground' ? 'ground' : `train ${frame}`}. A: {signed(state.velocityA)} m/s; B: {signed(state.velocityB)} m/s. t = {n(time)} s. {prediction && `Actual initial behavior: ${trainPrediction(challenge, velocity)}. ${velocity === challenge.velocityB ? 'Equal velocities leave the nonzero gap unchanged.' : ''}`}</p>
      <svg className="rm-scene" viewBox="0 0 660 245" role="img" aria-label={`Trains in ${frame} frame; separation ${n(state.separation)} m`}><rect width="660" height="245" rx="14" fill="#f0f6fa" /><rect x={x(state.zone - challenge.zoneTolerance)} y="40" width={2 * challenge.zoneTolerance / extent * 260} height="165" fill="#d8eecb" /><text x={x(state.zone)} y="26" textAnchor="middle">Delivery zone</text><path d="M25 109H635M25 189H635" stroke="#8399aa" strokeWidth="5" /><Train x={x(state.xA)} y={85} velocity={state.velocityA} label="A" /><Train x={x(state.xB)} y={165} velocity={state.velocityB} label="B" /><text x="25" y="230">Gold dots mark transfer points. Ground position increases right →</text></svg>
      <div className="rm-controls"><button type="button" onClick={() => begin()} disabled={running || complete || !prediction}>Run</button><button type="button" onClick={transfer} disabled={complete || time === 0}>Transfer</button><button type="button" onClick={() => begin(true)} disabled={running || time === 0}>Replay</button><button type="button" onClick={retry} disabled={running || complete}>Adjust and Retry</button>{complete && round < 4 && <button type="button" onClick={next} disabled={running}>Next Challenge</button>}</div>
      {feedback && <p role="status" className="rm-feedback">{feedback}</p>}<details><summary>Setup hint</summary><p>Try A/ground = {signed(challenge.solutionVelocityA)} m/s. Meeting time is gap / (vA − vB); its ground position must also lie in the delivery zone.</p></details>
    </>}
  </section>;
}

export function SpaceDockingGame({ onSuccess, onFailure }: GameProps) {
  const [round, setRound] = useState(0);
  const challenge = dockChallenges[round];
  const [velocity, setVelocity] = useState<MotionVector>({ x: 1, y: 0 });
  const [approachVelocity, setApproachVelocity] = useState(velocity);
  const [centered, setCentered] = useState(false);
  const [started, setStarted] = useState(false);
  const [stage, setStage] = useState<'approach' | 'flying' | 'dock' | 'failed' | 'complete'>('approach');
  const [time, setTime] = useState(0);
  const [run, setRun] = useState(0);
  const [feedback, setFeedback] = useState('');
  const credited = useRef(false);
  const evaluated = useRef(false);
  const replaying = useRef(false);
  const previousDistance = useRef(Infinity);
  const arrowId = `dock-arrow-${useId().replace(/:/g, '')}`;
  useRunClock(stage === 'flying', run, 20, (next) => {
    const current = dockState(challenge, approachVelocity, next);
    setTime(next);
    if (current.separation <= challenge.tolerance) { setStage('dock'); setFeedback('Approach paused within docking range. Fire a brief thruster maneuver by setting spacecraft velocity to match the station, then select Dock.'); }
    else if ((next > .1 && current.separation > previousDistance.current + .001) || next >= 20) { setStage('failed'); setFeedback('The spacecraft is moving away or missed the docking corridor. Retry from the initial positions and aim the relative velocity toward the station.'); if (!evaluated.current && !replaying.current) { evaluated.current = true; onFailure?.(); } }
    previousDistance.current = current.separation;
  });
  const state = dockState(challenge, approachVelocity, time, centered);
  const measuredVelocity = stage === 'flying' ? approachVelocity : velocity;
  const relative = { x: measuredVelocity.x - challenge.stationVelocity.x, y: measuredVelocity.y - challenge.stationVelocity.y };
  const speed = Math.hypot(relative.x, relative.y);
  const scale = Math.min(
    245 / Math.max(30, Math.abs(state.ship.x) + 15, Math.abs(state.station.x) + 15),
    110 / Math.max(20, Math.abs(state.ship.y) + 15, Math.abs(state.station.y) + 15),
  );
  const px = (value: number) => 330 + value * scale;
  const py = (value: number) => 150 - value * scale;
  const displayedVelocity = stage === 'complete' ? velocity : approachVelocity;
  const frameVelocity = centered ? { x: displayedVelocity.x - challenge.stationVelocity.x, y: displayedVelocity.y - challenge.stationVelocity.y } : displayedVelocity;
  const angle = Math.atan2(-frameVelocity.y, frameVelocity.x) * 180 / Math.PI;
  const begin = (replay = false) => { replaying.current = replay; if (!replay) { setApproachVelocity(velocity); evaluated.current = false; } setStage('flying'); setTime(0); setRun((value) => value + 1); previousDistance.current = Infinity; setFeedback(''); };
  const reset = () => { setStage('approach'); setTime(0); setFeedback(''); };
  const dock = () => {
    if (replaying.current) { setFeedback('Replay is a demonstration of the recorded approach. Select Retry from Initial Conditions to begin a new docking attempt.'); return; }
    const safe = state.separation <= challenge.tolerance && speed <= challenge.safeSpeed;
    if (safe && !credited.current && !replaying.current) { credited.current = true; evaluated.current = true; setStage('complete'); setFeedback(`Safe docking! Separation ${n(state.separation)} m and relative speed ${n(speed)} m/s are both within tolerance. Matching position alone would not be enough.`); onSuccess(); }
    else { setFeedback(`Unsafe docking: separation ${n(state.separation)} m (maximum ${challenge.tolerance} m), relative speed ${n(speed)} m/s (maximum ${challenge.safeSpeed} m/s). The approach is paused. Match both velocity components and try again.`); if (!evaluated.current && !replaying.current) { evaluated.current = true; onFailure?.(); } }
  };
  const next = () => { const index = round + 1; setRound(index); setVelocity(dockChallenges[index].stationVelocity); setApproachVelocity(dockChallenges[index].stationVelocity); setTime(0); setStage('approach'); setFeedback(''); credited.current = false; };
  const solution = dockingSolution(challenge);
  return <section className="rm-game" aria-label="Space Docking Academy game"><h3>Space Docking Academy</h3><p>Build a five-module station. In Approach, choose a constant spacecraft velocity that closes the gap. Near the station, the simulation pauses for a brief thruster maneuver: match the station’s velocity and Dock. Right (+x) and up (+y) are positive. Velocities stay constant between maneuvers.</p>
    <MathBlock expression={'\\vec v_{C/S}=\\vec v_{C/G}-\\vec v_{S/G}'} block /><p>C = spacecraft, S = station, G = shared external frame. Challenge {round + 1}: station/G velocity ({signed(challenge.stationVelocity.x)}, {signed(challenge.stationVelocity.y)}) m/s. Initial spacecraft/G position ({challenge.ship.x}, {challenge.ship.y}) m; station/G position ({challenge.station.x}, {challenge.station.y}) m; separation {n(Math.hypot(challenge.station.x - challenge.ship.x, challenge.station.y - challenge.ship.y))} m. Dock within {challenge.tolerance} m at no more than {challenge.safeSpeed} m/s relative speed.</p>
    <Tokens count={round + Number(stage === 'complete')} kind="modules" />
    {!started ? <button type="button" onClick={() => setStarted(true)}>Start</button> : <>
      <div className="rm-controls">{(['x', 'y'] as const).filter((axis) => axis === 'x' || round >= 2).map((axis) => <label key={axis}>Spacecraft {axis} velocity relative to external frame (m/s)<input type="range" min="-8" max="8" step=".25" value={velocity[axis]} disabled={stage === 'flying' || stage === 'failed' || stage === 'complete'} onChange={(event) => { evaluated.current = false; setVelocity({ ...velocity, [axis]: Number(event.target.value) }); }} /><output>{signed(velocity[axis])} m/s</output></label>)}<label>Reference frame<select value={centered ? 'station' : 'external'} onChange={(event) => setCentered(event.target.value === 'station')}><option value="external">External view</option><option value="station">Station-centered view</option></select></label></div>
      <p>Stage: {stage === 'flying' ? 'Approach in flight' : stage}. Separation: {n(state.separation)} m. Docking speed after selected maneuver: <strong>{n(speed)} m/s</strong>. Relative velocity: ({signed(relative.x)}, {signed(relative.y)}) m/s. t = {n(time)} s.</p>
      <svg className="rm-scene rm-space-scene" viewBox="0 0 660 300" role="img" aria-label={`Spacecraft and station in ${centered ? 'station-centered' : 'external'} frame; separation ${n(state.separation)} m`}><defs><marker id={arrowId} markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#ffc45c" /></marker></defs><rect width="660" height="300" rx="14" fill="#172c46" />{[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={35 + i * 110} cy={30 + i % 3 * 90} r="2" fill="#e5f4ff" />)}<g transform={`translate(${px(state.station.x)} ${py(state.station.y)})`}><path d="M-31-24V24M31-24V24" stroke="#779ad0" strokeWidth="14" /><rect x="-23" y="-13" width="46" height="26" rx="8" fill="#e2ebf5" /><circle r="7" fill="#6fc7cb" /><text y="-35" textAnchor="middle" fill="white">Station</text></g><g transform={`translate(${px(state.ship.x)} ${py(state.ship.y)})`}><g transform={`rotate(${angle})`}><path d="M-17-10L23 0L-17 10L-10 0Z" fill="#b8a0d7" stroke="#f1e8ff" strokeWidth="2" /><circle cx="4" r="4" fill="#78d3e1" /></g><text y="33" textAnchor="middle" fill="white">Spacecraft</text><line x1="0" y1="0" x2={relative.x * 11} y2={-relative.y * 11} stroke="#ffc45c" strokeWidth="3" markerEnd={speed > .01 ? `url(#${arrowId})` : undefined} /></g><text x="20" y="280" fill="white">Gold arrow: spacecraft relative to station · +x → +y ↑</text></svg>
      <div className="rm-controls"><button type="button" onClick={() => begin()} disabled={stage !== 'approach'}>Approach</button><button type="button" onClick={dock} disabled={stage !== 'dock'}>Dock</button><button type="button" onClick={() => begin(true)} disabled={stage === 'flying' || stage === 'approach' || stage === 'complete'}>Replay</button><button type="button" onClick={reset} disabled={stage === 'flying' || stage === 'complete'}>Retry from Initial Conditions</button>{stage === 'complete' && round < 4 && <button type="button" onClick={next}>Next Challenge</button>}</div>
      {feedback && <p role="status" className="rm-feedback">{feedback}</p>}<details><summary>Docking hint</summary><p>For the approach try spacecraft/G = ({signed(solution.x)}, {signed(solution.y)}) m/s. This reaches the station in 8 s. In the Dock stage, match the station’s velocity ({signed(challenge.stationVelocity.x)}, {signed(challenge.stationVelocity.y)}) m/s.</p></details>
    </>}
  </section>;
}
