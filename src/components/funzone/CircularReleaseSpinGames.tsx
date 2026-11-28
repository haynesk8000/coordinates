import { useId, useRef, useState } from 'react';
import { MathBlock } from '../MathBlock';
import { capsuleState, evaluateRelease, evaluateSpin, releaseChallenges, releaseTime, releaseVelocity, spinChallenges, type SpinSettings } from '../../physics/circularReleaseSpinGames';
import { useCircularPlayback, type CircularGameProps } from './CircularGameShared';

const number = (value: number) => Number(value.toFixed(2));
const firstRound = (completed: readonly number[]) => [0, 1, 2, 3, 4].find((round) => !completed.includes(round)) ?? 0;
function SupplyStation({ completed }: { completed: readonly number[] }) {
  const won = completed.length === 5;
  return <div className={won ? 'cm-victory' : 'cm-collection'}><svg viewBox="0 0 360 100" role="img" aria-label={won ? 'Rescue station celebration with five supplies delivered' : `${completed.length} supply capsules delivered`}><path d="M15 88H345" stroke="#7e9caf" strokeWidth="4" /><path d="M270 70V20H330V70M262 20L300 3L338 20" fill="#f3d8a4" stroke="#6a777e" strokeWidth="3" />{[0, 1, 2, 3, 4].map((id) => <g key={id} className={won ? 'cm-celebrant' : ''} transform={`translate(${35 + id * 44} 65)`} opacity={completed.includes(id) ? 1 : .15}><rect x="-14" y="-16" width="28" height="30" rx="5" fill="#edab4e" stroke="#7d5825" /><path d="M-14 0H14M0-16V14" stroke="#fff0ba" strokeWidth="4" /><circle cy="-35" r="7" fill="#ebb58d" /><path d="M0-27V-15M-10-28L0-23L10-28" fill="none" stroke="#318ca0" strokeWidth="4" /></g>)}</svg>{won && <p role="status">Five capsules delivered! The rescue station celebrates. ✨</p>}</div>;
}
function NumberControl({ label, value, min, max, step, disabled, onChange }: { label: string; value: number; min: number; max: number; step: number; disabled: boolean; onChange: (value: number) => void }) {
  const change = (raw: string) => { const next = Number(raw); if (raw !== '' && Number.isFinite(next)) onChange(Math.min(max, Math.max(min, next))); };
  return <label>{label}<input type="range" aria-label={`${label} slider`} value={value} min={min} max={max} step={step} disabled={disabled} onChange={(event) => change(event.target.value)} /><input type="number" aria-label={label} value={value} min={min} max={max} step={step} disabled={disabled} onChange={(event) => change(event.target.value)} /></label>;
}
export function ReleaseRescueGame({ completed, onComplete, active = true }: CircularGameProps) {
  const [round, setRound] = useState(() => firstRound(completed));
  const challenge = releaseChallenges[round];
  const [started, setStarted] = useState(false);
  const [angleDegrees, setAngleDegrees] = useState(0);
  const [hint, setHint] = useState(round === 0);
  const [manual, setManual] = useState(false);
  const [manualAt, setManualAt] = useState<number | null>(null);
  const [attemptAngle, setAttemptAngle] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [run, setRun] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [result, setResult] = useState<boolean | null>(null);
  const replaying = useRef(false);
  const lastAttempt = useRef({ angle: 0, manualAt: null as number | null, manual: false });
  const credited = useRef(new Set(completed));
  const orbitPeriod = 2 * Math.PI / challenge.angularSpeed;
  const duration = manual ? orbitPeriod + challenge.flightTime : releaseTime(challenge, attemptAngle) + challenge.flightTime;
  const fraction = useCircularPlayback({ playing, run, active, durationMs: manual ? duration * 2000 : 4500, onFinish: () => {
    setPlaying(false);
    const releaseAngle = manual ? (manualAt === null ? null : challenge.direction * challenge.angularSpeed * manualAt) : attemptAngle;
    lastAttempt.current = { angle: attemptAngle, manualAt, manual };
    const evaluation = releaseAngle === null ? null : evaluateRelease(challenge, releaseAngle);
    const success = evaluation?.success ?? false;
    setResult(success);
    setFeedback(releaseAngle === null ? 'No capsule was released during the first orbit. Retry, then select Release Capsule while the arm turns in slow motion.' : `${success ? 'Supplies delivered!' : 'The capsule missed the rescue zone.'} At release, its speed remains ${number(challenge.angularSpeed * challenge.radius)} m/s along the forward tangent. Closest target approach: ${number(evaluation!.missDistance)} m; target tolerance: ${number(challenge.targetRadius)} m. With no net horizontal force after release, the velocity stays constant: the capsule neither continues curving nor moves radially outward.${replaying.current ? ' Replay awards no additional progress.' : ''}`);
    if (success && !replaying.current && !credited.current.has(round)) { credited.current.add(round); onComplete(round); }
  } });
  const time = run === 0 ? 0 : fraction * duration;
  const shownAngle = playing || run > 0 ? attemptAngle : angleDegrees * Math.PI / 180;
  const releasedAt = manual ? manualAt ?? Infinity : undefined;
  const state = capsuleState(challenge, shownAngle, time, releasedAt);
  const markerId = `capsule-tangent-${useId().replace(/:/g, '')}`;
  const extent = Math.max(challenge.radius + 2, Math.abs(challenge.target.x) + 3, Math.abs(challenge.target.y) + 3);
  const scale = 132 / extent;
  const x = (value: number) => 330 + value * scale;
  const y = (value: number) => 165 - value * scale;
  const trail = Array.from({ length: 100 }, (_, index) => capsuleState(challenge, shownAngle, time * index / 99, releasedAt).position).map((point, index) => `${index ? 'L' : 'M'}${x(point.x)} ${y(point.y)}`).join(' ');
  const hintAngle = manual ? challenge.direction * challenge.angularSpeed * (manualAt ?? time) : shownAngle;
  const releasePoint = { x: challenge.radius * Math.cos(hintAngle), y: challenge.radius * Math.sin(hintAngle) };
  const tangent = releaseVelocity(challenge.radius, challenge.angularSpeed, challenge.direction, hintAngle);
  const startRun = (replay = false) => {
    replaying.current = replay;
    if (replay) { setAttemptAngle(lastAttempt.current.angle); setManual(lastAttempt.current.manual); setManualAt(lastAttempt.current.manualAt); }
    else { setAttemptAngle(angleDegrees * Math.PI / 180); setManualAt(null); }
    setResult(null); setFeedback(''); setRun((value) => value + 1); setPlaying(true);
  };
  const next = () => { setRound((value) => value + 1); setAngleDegrees(0); setAttemptAngle(0); setRun(0); setManualAt(null); setResult(null); setFeedback(''); setHint(false); };
  return <section className="rm-game cm-game" aria-label="Release to Rescue game"><h3>Release to Rescue</h3><p>Deliver five supply capsules from a rotating arm on a frictionless horizontal surface. Choose a release angle measured counterclockwise from the right (+x), then Run. The capsule follows its instantaneous forward tangent after release. The standard mode is untimed; calculate and adjust as often as you like.</p><p>Challenge {round + 1} / 5 · Radius {number(challenge.radius)} m (not diameter) · Angular speed {number(challenge.angularSpeed)} rad/s · Rotation: {challenge.direction === 1 ? 'counterclockwise' : 'clockwise'} · Target radius {number(challenge.targetRadius)} m.</p><MathBlock expression={'v=\\omega r,\\qquad \\vec r(t)=\\vec r_{\\mathrm{release}}+\\vec v_{\\mathrm{release}}(t-t_{\\mathrm{release}})'} block /><SupplyStation completed={completed} />
    {!started ? <button type="button" onClick={() => setStarted(true)}>Start</button> : <>
      <div className="rm-controls cm-controls"><NumberControl label="Release angle (degrees)" value={angleDegrees} min={0} max={359} step={1} disabled={playing || manual} onChange={(value) => { setAngleDegrees(value); setRun(0); setResult(null); }} /><label><input type="checkbox" checked={manual} disabled={playing} onChange={(event) => { setManual(event.target.checked); setRun(0); setManualAt(null); }} /> Manual release with slow-motion playback (optional)</label><label><input type="checkbox" checked={hint} onChange={(event) => setHint(event.target.checked)} /> Show forward tangent hint</label></div>
      <p>Rescue target center: ({number(challenge.target.x)}, {number(challenge.target.y)}) m. Simulated time: {number(time)} s. {manual ? `Manual playback runs at 0.5× physical speed: ${number(duration * 2)} playback seconds represent ${number(duration)} simulated seconds. Select Release Capsule during the first orbit.` : 'Playback compresses the physical motion into 4.5 seconds.'}</p>
      <svg className="rm-scene cm-scene" viewBox="0 0 660 340" role="img" aria-label={`Rotating arm and rescue capsule; ${state.released ? 'capsule moving along a straight tangent' : 'capsule on circular path'}`}><defs><marker id={markerId} markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#a64f2b" /></marker></defs><rect width="660" height="340" rx="15" fill="#f0f8f7" /><circle cx="330" cy="165" r={challenge.radius * scale} fill="#e1f0ef" stroke="#79a8b4" strokeWidth="2" strokeDasharray="5 5" /><circle cx={x(challenge.target.x)} cy={y(challenge.target.y)} r={challenge.targetRadius * scale} fill="#b5df9f" stroke="#397f48" strokeWidth="3" /><text x={x(challenge.target.x)} y={y(challenge.target.y) - challenge.targetRadius * scale - 8} textAnchor="middle">Rescue target</text><path d={trail} fill="none" stroke="#368ba0" strokeWidth="3" /><line x1="330" y1="165" x2={x(challenge.radius * Math.cos(challenge.direction * challenge.angularSpeed * time))} y2={y(challenge.radius * Math.sin(challenge.direction * challenge.angularSpeed * time))} stroke="#8898a8" strokeWidth="6" /><circle cx="330" cy="165" r="6" fill="#506b7b" />{(hint || result === false) && <line x1={x(releasePoint.x)} y1={y(releasePoint.y)} x2={x(releasePoint.x + tangent.x * 1.5)} y2={y(releasePoint.y + tangent.y * 1.5)} stroke="#a64f2b" strokeWidth="2" strokeDasharray="5 3" markerEnd={`url(#${markerId})`} />}<circle cx={x(releasePoint.x)} cy={y(releasePoint.y)} r="6" fill="none" stroke="#a64f2b" strokeWidth="2" /><g transform={`translate(${x(state.position.x)} ${y(state.position.y)}) rotate(${Math.atan2(-state.velocity.y, state.velocity.x) * 180 / Math.PI})`}><path d="M-11-7H6L15 0L6 7H-11Z" fill="#eca54e" stroke="#895d2d" strokeWidth="2" /></g><text x="18" y="320">+x → · +y ↑ · {challenge.direction === 1 ? 'Counterclockwise ↺' : 'Clockwise ↻'}</text></svg>
      <div className="rm-controls cm-controls"><button type="button" disabled={playing} onClick={() => startRun()}>Run</button>{manual && <button type="button" disabled={!playing || manualAt !== null || time >= orbitPeriod || replaying.current} onClick={() => setManualAt(time)}>Release Capsule</button>}<button type="button" disabled={playing || run === 0} onClick={() => startRun(true)}>Replay</button><button type="button" disabled={playing || run === 0} onClick={() => { setRun(0); setResult(null); setFeedback('Adjust the release point and try again.'); }}>Retry</button>{(completed.includes(round) || credited.current.has(round)) && round < 4 && <button type="button" disabled={playing} onClick={next}>Next Challenge</button>}</div>
      {feedback && <p role="status" className="rm-feedback cm-feedback">{feedback}</p>}<details><summary>Calculation hint</summary><p>The target lies on a forward tangent near release angle {number(challenge.solutionAngle * 180 / Math.PI)}°. At the marked point, velocity is perpendicular to the arm in the rotation direction. Its magnitude is ωr = {number(challenge.angularSpeed * challenge.radius)} m/s.</p></details>
    </>}
  </section>;
}

function DanceFloor({ completed }: { completed: readonly number[] }) {
  const won = completed.length === 5;
  return <div className={won ? 'cm-victory' : 'cm-collection'}><svg viewBox="0 0 360 100" role="img" aria-label={won ? 'Robot dance celebration on a fully powered dance floor' : `${completed.length} of five robot dance floor sections powered`}>{[0, 1, 2, 3, 4].map((id) => <g key={id} transform={`translate(${40 + id * 70} 47)`}><rect x="-29" y="-35" width="58" height="77" rx="8" fill={completed.includes(id) ? ['#6cc4c0', '#b48cd4', '#e7b562', '#7bb3db', '#e694ab'][id] : '#e0e7ed'} /><g className={won ? 'cm-celebrant' : ''}><rect x="-13" y="-23" width="26" height="21" rx="4" fill="#eef5ff" stroke="#4c627d" strokeWidth="2" /><circle cx="-5" cy="-14" r="2" /><circle cx="5" cy="-14" r="2" /><path d="M0-2V15M-17 4L0 0L17 4M0 15L-10 26M0 15L10 26" stroke="#4c627d" strokeWidth="4" fill="none" /></g></g>)}</svg>{won && <p role="status">All five dance-floor sections powered! Robot dance celebration! ✨</p>}</div>;
}
export function SpinLabGame({ completed, onComplete, active = true }: CircularGameProps) {
  const [round, setRound] = useState(() => firstRound(completed));
  const challenge = spinChallenges[round];
  const [settings, setSettings] = useState<SpinSettings>({ radiusA: challenge.radiusA, omegaA: challenge.omegaA });
  const [attempt, setAttempt] = useState(settings);
  const [prediction, setPrediction] = useState('');
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [run, setRun] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [revealed, setRevealed] = useState(false);
  const replaying = useRef(false);
  const credited = useRef(new Set(completed));
  const duration = 6;
  const fraction = useCircularPlayback({ playing, run, active, durationMs: 4500, onFinish: () => {
    setPlaying(false); setRevealed(true);
    const result = evaluateSpin(challenge, attempt);
    setFeedback(`${result.success ? 'Comparison achieved!' : 'The requested relationship was not achieved yet.'} A: v = ${number(result.a.speed)} m/s, T = ${number(result.a.period)} s, aᶜ = ${number(result.a.acceleration)} m/s². B: v = ${number(result.b.speed)} m/s, T = ${number(result.b.period)} s, aᶜ = ${number(result.b.acceleration)} m/s². Period depends only on angular speed; speed scales as ωr, while inward acceleration scales as ω²r. Relationships are accepted within 4%.${replaying.current ? ' Replay awards no additional progress.' : ''}`);
    if (result.success && !replaying.current && !credited.current.has(round)) { credited.current.add(round); onComplete(round); }
  } });
  const measured = evaluateSpin(challenge, attempt);
  const visible = run > 0 ? attempt : settings;
  const scale = 18;
  const time = run === 0 ? 0 : fraction * duration;
  const begin = (replay = false) => { replaying.current = replay; if (!replay) setAttempt({ ...settings }); setRevealed(false); setFeedback(''); setRun((value) => value + 1); setPlaying(true); };
  const next = () => { const index = round + 1; setRound(index); setSettings({ radiusA: spinChallenges[index].radiusA, omegaA: spinChallenges[index].omegaA }); setPrediction(''); setRevealed(false); setFeedback(''); setRun(0); };
  return <section className="rm-game cm-game" aria-label="Spin Lab Showdown game"><h3>Spin Lab Showdown</h3><p>Power five sections of a robot dance floor. Adjust only the permitted settings, write a brief prediction, then Spin both platforms together. Compare equal-time markers and the measured results. Standard play has no countdown or answer time limit.</p><p>Challenge {round + 1} / 5: <strong>{challenge.title}</strong>. {challenge.instructions} Numerical tolerance: 4%.</p><MathBlock expression={'v=\\omega r,\\qquad T=\\frac{2\\pi}{\\omega},\\qquad a_c=\\omega^2r'} block /><DanceFloor completed={completed} />
    {!started ? <button type="button" onClick={() => setStarted(true)}>Start</button> : <>
      <div className="rm-controls cm-controls">{challenge.adjustable.includes('radiusA') && <NumberControl label="Robot A radius (m)" value={settings.radiusA} min={1} max={6} step={.01} disabled={playing} onChange={(value) => { setSettings({ ...settings, radiusA: value }); setRun(0); setRevealed(false); }} />}{challenge.adjustable.includes('omegaA') && <NumberControl label="Robot A angular speed (rad/s)" value={settings.omegaA} min={.3} max={3} step={.01} disabled={playing} onChange={(value) => { setSettings({ ...settings, omegaA: value }); setRun(0); setRevealed(false); }} />}<label>Your prediction<textarea aria-label="Your prediction" value={prediction} disabled={playing} onChange={(event) => setPrediction(event.target.value)} placeholder="Describe how A and B will compare." /></label></div>
      <p>Robot A: radius {number(visible.radiusA)} m, angular speed {number(visible.omegaA)} rad/s. Robot B: radius {challenge.radiusB} m, angular speed {challenge.omegaB} rad/s. Radii are distances from platform centers. Both rotate counterclockwise at constant angular speeds.</p>
      <svg className="rm-scene cm-scene" viewBox="0 0 660 295" role="img" aria-label="Two rotating robot platforms with position markers at equal 0.5 second intervals"><rect width="660" height="295" rx="15" fill="#eef5fc" />{[{ name: 'A', radius: visible.radiusA, omega: visible.omegaA, center: 170, color: '#407ea1' }, { name: 'B', radius: challenge.radiusB, omega: challenge.omegaB, center: 490, color: '#956ab1' }].map((robot) => {
        const angle = robot.omega * time;
        const radius = robot.radius * scale;
        const robotX = robot.center + radius * Math.cos(angle); const robotY = 145 - radius * Math.sin(angle);
        return <g key={robot.name}><text x={robot.center} y="23" textAnchor="middle">Robot {robot.name}</text><circle cx={robot.center} cy="145" r={radius} fill="#e3ebf7" stroke={robot.color} strokeWidth="3" /><circle cx={robot.center} cy="145" r="5" fill={robot.color} /><line x1={robot.center} y1="145" x2={robotX} y2={robotY} stroke={robot.color} strokeDasharray="4 3" />{Array.from({ length: Math.min(13, Math.floor(time / .5) + 1) }, (_, i) => { const phase = robot.omega * i * .5; return <circle key={i} cx={robot.center + radius * Math.cos(phase)} cy={145 - radius * Math.sin(phase)} r="3.5" fill={robot.color} opacity=".7" />; })}<g transform={`translate(${robotX} ${robotY}) rotate(${-angle * 180 / Math.PI - 90})`}><path d="M-12-10H8L16 0L8 10H-12Z" fill={robot.color} stroke="#fff" strokeWidth="2" /><circle cx="7" cy="-4" r="2" fill="#fff" /><circle cx="7" cy="4" r="2" fill="#fff" /></g><text x={robot.center} y="275" textAnchor="middle">r = {number(robot.radius)} m · ω = {number(robot.omega)} rad/s</text></g>;
      })}<text x="330" y="293" textAnchor="middle">Simulated t = {number(time)} s · dots every 0.5 s · playback 4.5 s</text></svg>
      <div className="rm-controls cm-controls"><button type="button" disabled={playing || prediction.trim().length === 0} onClick={() => begin()}>Spin</button><button type="button" disabled={playing || run === 0} onClick={() => begin(true)}>Replay</button><button type="button" disabled={playing || run === 0} onClick={() => { setRun(0); setRevealed(false); setFeedback('Adjust the permitted settings and update your prediction before another attempt.'); }}>Retry</button>{(completed.includes(round) || credited.current.has(round)) && round < 4 && <button type="button" disabled={playing} onClick={next}>Next Challenge</button>}</div>
      {revealed && <div className="cm-results"><p>Robot A: v = {number(measured.a.speed)} m/s · T = {number(measured.a.period)} s · aᶜ = {number(measured.a.acceleration)} m/s².</p><p>Robot B: v = {number(measured.b.speed)} m/s · T = {number(measured.b.period)} s · aᶜ = {number(measured.b.acceleration)} m/s².</p></div>}{feedback && <p role="status" className="rm-feedback cm-feedback">{feedback}</p>}<details><summary>Comparison hint</summary><p>A suitable setup is rA = {number(challenge.solution.radiusA)} m and ωA = {number(challenge.solution.omegaA)} rad/s. Changing radius scales speed and acceleration linearly without changing period. Doubling angular speed halves period, doubles speed, and quadruples acceleration at fixed radius.</p></details>
    </>}
  </section>;
}
