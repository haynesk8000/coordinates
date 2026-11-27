import { useEffect, useRef, useState } from 'react';
import { MathBlock } from '../MathBlock';
import { canTransfer, trainChallenges, trainMeeting, trainState } from '../../physics/relativeTrainDockGames';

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
function Tokens({ count }: { count: number }) {
  return <div className={`rm-progress ${count === 5 ? 'rm-victory' : ''}`} aria-label={`${count} of 5 packages`}><progress value={count} max={5} aria-label="packages completed" /><p>{count} / 5 packages</p><svg viewBox="0 0 300 70" role="img" aria-label={count === 5 ? 'Truck depot celebration' : 'packages collected'}>
    <path d="M15 58H285" stroke="#69869a" strokeWidth="3" />
    {Array.from({ length: 5 }, (_, i) => <g key={i} transform={`translate(${35 + i * 56} 32)`} className={count === 5 ? 'rm-celebrant' : ''} opacity={i < count ? 1 : .2}><rect x="-18" y="-18" width="36" height="36" fill="#d5a34c" stroke="#785424" /><path d="M0-18V18M-18 0H18" stroke="#f6dc9e" strokeWidth="4" /></g>)}
  </svg>{count === 5 && <p role="status">Five packages delivered! The truck depot celebrates. ✨</p>}</div>;
}
function Truck({ x, y, velocity, label }: { x: number; y: number; velocity: number; label: string }) {
  return <g transform={`translate(${x} ${y})`} aria-label={`Truck ${label}, ${signed(velocity)} m/s in selected frame`}><g transform={`scale(${velocity < 0 ? -1 : 1} 1)`}><rect x="-36" y="-20" width="43" height="34" rx="2" fill={label === 'A' ? '#368e9e' : '#9166b1'} stroke="#334b63" strokeWidth="2" /><path d="M9-12H25L35 0V14H9Z" fill={label === 'A' ? '#237487' : '#754798'} stroke="#334b63" strokeWidth="2" /><path d="M14-8H23L29 0H14Z" fill="#cdeef8" /><circle cx="-24" cy="17" r="6" fill="#35475c" /><circle cx="23" cy="17" r="6" fill="#35475c" /></g><circle r="5" fill="#ffe363" stroke="#6b530e" /><text y="-25" textAnchor="middle">{label}</text></g>;
}
export function CatchTruckGame({ onSuccess, onFailure }: GameProps) {
  const [round, setRound] = useState(0);
  const challenge = trainChallenges[round];
  const [velocity, setVelocity] = useState(3);
  const [frame, setFrame] = useState<'ground' | 'A' | 'B'>('ground');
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
  const next = () => { setRunning(false); const nextRound = round + 1; setRound(nextRound); setVelocity(trainChallenges[nextRound].velocityB); setTime(0); setFeedback(''); setComplete(false); credited.current = false; };
  return <section className="rm-game" aria-label="Catch That Truck! game"><h3>Catch That Truck!</h3><p>Deliver five packages between gold transfer points. Choose truck A’s ground velocity, then Run and Transfer inside the marked ground delivery zone. The simulation pauses at alignment so timing is generous. Right is positive (+).</p>
    <MathBlock expression={'\\vec v_{A/B}=\\vec v_{A/G}-\\vec v_{B/G}'} block /><p>A and B are trucks; G is ground. Challenge {round + 1}: initial signed gap B − A = {challenge.gap} m; B/ground = {signed(challenge.velocityB)} m/s. Delivery zone: {challenge.zone} ± {challenge.zoneTolerance} m.</p>
    <Tokens count={round + Number(complete)} />
    {!started ? <button type="button" onClick={() => setStarted(true)}>Start</button> : <>
      <div className="rm-controls"><label>Truck A velocity relative to ground (m/s)<input type="range" min="-8" max="8" step=".5" value={velocity} disabled={running || time > 0 || complete} onChange={(event) => setVelocity(Number(event.target.value))} /><output>{signed(velocity)} m/s</output></label><label>Ride Along<select value={frame} onChange={(event) => setFrame(event.target.value as typeof frame)}><option value="ground">Ground frame</option><option value="A">Truck A frame</option><option value="B">Truck B frame</option></select></label></div>
      <p>Selected frame: {frame === 'ground' ? 'ground' : `truck ${frame}`}. A: {signed(state.velocityA)} m/s; B: {signed(state.velocityB)} m/s. t = {n(time)} s.</p>
      <svg className="rm-scene" viewBox="0 0 660 245" role="img" aria-label={`Trucks in ${frame} frame; separation ${n(state.separation)} m`}><rect width="660" height="245" rx="14" fill="#f0f6fa" /><rect x={x(state.zone - challenge.zoneTolerance)} y="40" width={2 * challenge.zoneTolerance / extent * 260} height="165" fill="#d8eecb" /><text x={x(state.zone)} y="26" textAnchor="middle">Delivery zone</text><path d="M25 109H635M25 189H635" stroke="#8399aa" strokeWidth="50" /><path d="M25 109H635M25 189H635" stroke="#fff" strokeWidth="2" strokeDasharray="14 12" /><Truck x={x(state.xA)} y={85} velocity={state.velocityA} label="A" /><Truck x={x(state.xB)} y={165} velocity={state.velocityB} label="B" /><text x="25" y="230">Gold dots mark transfer points. Ground position increases right →</text></svg>
      <div className="rm-controls"><button type="button" onClick={() => begin()} disabled={running || complete}>Run</button><button type="button" onClick={transfer} disabled={complete || time === 0}>Transfer</button><button type="button" onClick={() => begin(true)} disabled={running || time === 0}>Replay</button><button type="button" onClick={retry} disabled={running || complete}>Adjust and Retry</button>{complete && round < 4 && <button type="button" onClick={next} disabled={running}>Next Challenge</button>}</div>
      {feedback && <p role="status" className="rm-feedback">{feedback}</p>}<details><summary>Setup hint</summary><p>Try A/ground = {signed(challenge.solutionVelocityA)} m/s. Meeting time is gap / (vA − vB); its ground position must also lie in the delivery zone.</p></details>
    </>}
  </section>;
}
