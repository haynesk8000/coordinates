import { useEffect, useMemo, useRef, useState } from 'react';
import { MathBlock } from '../MathBlock';
import { observedPosition, observedVelocity, observerAnswerPositions, observerChallenges, observerChoices, observerNames, observerSymbols, velocityAnswer, type MotionObserver } from '../../physics/relativeObserverGame';

const objects: MotionObserver[] = ['road', 'bus', 'passenger'];

export function WhoseMotionGame({ onSuccess, onFailure }: { onSuccess: () => void; onFailure?: () => void }) {
  const [started, setStarted] = useState(false);
  const [round, setRound] = useState(0);
  const [frame, setFrame] = useState<MotionObserver>(observerChallenges[0].observer);
  const [answered, setAnswered] = useState<number | null>(null);
  const [solved, setSolved] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [replay, setReplay] = useState(0);
  const [answerPositions] = useState(observerAnswerPositions);
  const awarded = useRef(new Set<number>());
  const challenge = observerChallenges[round];
  const answer = observedVelocity(challenge, challenge.target, challenge.observer);
  const choices = useMemo(() => observerChoices(answer, answerPositions[round]), [answer, answerPositions, round]);
  const count = round + (solved ? 1 : 0);
  const won = count === 5;

  useEffect(() => {
    if (!playing) return;
    let animation = 0;
    let start: number | undefined;
    const tick = (timestamp: number) => {
      start ??= timestamp;
      const elapsed = Math.min((timestamp - start) / 1000, 2);
      setSeconds(elapsed);
      if (elapsed < 2) animation = requestAnimationFrame(tick);
      else setPlaying(false);
    };
    animation = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animation);
  }, [playing, replay]);

  const play = () => { setSeconds(0); setPlaying(true); setReplay(value => value + 1); };
  const choose = (value: number) => {
    if (solved) return;
    setAnswered(value);
    setFrame(challenge.observer);
    play();
    if (value === answer) {
      setSolved(true);
      if (!awarded.current.has(round)) {
        awarded.current.add(round);
        onSuccess();
      }
    } else {
      onFailure?.();
    }
  };
  const next = () => {
    const nextRound = round + 1;
    setRound(nextRound);
    setFrame(observerChallenges[nextRound].observer);
    setAnswered(null);
    setSolved(false);
    setPlaying(false);
    setSeconds(0);
  };
  const x = (object: MotionObserver) => 310 + observedPosition(challenge, object, frame, seconds) * 4;
  const direction = (object: MotionObserver) => observedVelocity(challenge, object, frame) < 0 ? -1 : 1;

  return <section className="rm-game" aria-label="Whose Motion Is It? game">
    <h3>Whose Motion Is It?</h3>
    <p>Find velocities from different observers. Right is positive (+); left is negative (−). Choose one answer, watch the motion, and light five distinct wheel sections to win. Use Replay and the frame controls to compare the same scene.</p>
    <MathBlock expression="\\vec{v}_{O/F}=\\vec{v}_{O/R}-\\vec{v}_{F/R}" label="Object velocity relative to a frame equals object road velocity minus frame road velocity" />
    <p>O = selected object, F = selected frame, R = road, B = bus, P = passenger. All velocities use m/s.</p>
    {!started ? <button type="button" onClick={() => setStarted(true)}>Start</button> : <>
      <p className="rm-progress" aria-live="polite">Wheel lights: {count} / 5 · Challenge {round + 1} of 5</p>
      <p>{challenge.description}</p>
      <p>Bus relative to road: <strong>{velocityAnswer(challenge.busVelocity)}</strong>. Passenger relative to bus: <strong>{velocityAnswer(challenge.walkingVelocity)}</strong>.</p>
      <div className="rm-controls" role="group" aria-label="Observer reference frame">
        {objects.map(object => <button key={object} type="button" aria-pressed={frame === object} onClick={() => setFrame(object)}>View from {observerNames[object]}</button>)}
      </div>
      <p>Viewing from the <strong>{observerNames[frame]}</strong> (highlighted, stationary). Positive direction: right →</p>
      <svg className="rm-scene" viewBox="0 0 660 285" role="img" aria-label={`Bus, passenger and roadside observer viewed from the ${observerNames[frame]}`}>
        <rect x="0" y="150" width="660" height="60" rx="8" fill="#e2e8f0" />
        {[0, 1, 2, 3, 4, 5, 6].map(mark => <line key={mark} x1={mark * 110 - observedPosition(challenge, frame, 'road', seconds) * 4} y1="195" x2={mark * 110 + 45 - observedPosition(challenge, frame, 'road', seconds) * 4} y2="195" stroke="#64748b" strokeWidth="3" />)}
        <g data-testid="observer-bus" transform={`translate(${x('bus')} 120)`}>
          <rect x="-105" y="-45" width="210" height="90" rx="12" fill="#dbeafe" stroke={frame === 'bus' ? '#d97706' : '#2563eb'} strokeWidth={frame === 'bus' ? 5 : 2} />
          <path d={observedVelocity(challenge, 'bus', frame) === 0 ? '' : `M${direction('bus') * 86} -30 L${direction('bus') * 100} -17 L${direction('bus') * 86} -4`} stroke="#2563eb" strokeWidth="5" fill="none" />
          <circle cx="-65" cy="48" r="12" fill="#334155" /><circle cx="65" cy="48" r="12" fill="#334155" />
          <text x="0" y="-57" textAnchor="middle">Bus {observedVelocity(challenge, 'bus', frame) === 0 ? '(stationary)' : direction('bus') < 0 ? '←' : '→'}</text>
        </g>
        {(['passenger', 'road'] as const).map(object => <g key={object} data-testid={`observer-${object}`} transform={`translate(${x(object)} ${object === 'passenger' ? 112 : 235})`}>
          <circle r="13" cy="-15" fill={object === 'passenger' ? '#7c3aed' : '#15803d'} stroke={frame === object ? '#d97706' : 'white'} strokeWidth={frame === object ? 5 : 2} />
          <circle cx={direction(object) * 6} cy="-18" r="2" fill="white" />
          <path d={`M0 0 L0 18 M0 6 L${direction(object) * 15} 0 M0 18 L-10 29 M0 18 L10 29`} fill="none" stroke={object === 'passenger' ? '#7c3aed' : '#15803d'} strokeWidth="4" />
          <text x="0" y={object === 'passenger' ? -35 : 45} textAnchor="middle">{object === 'passenger' ? 'Passenger' : 'Roadside observer'}</text>
        </g>)}
      </svg>
      <p>Velocities relative to the {observerNames[frame]}:</p>
      <ul className="rm-velocity-list">{objects.map(object => <li key={object}>{observerNames[object]}: <strong>{velocityAnswer(observedVelocity(challenge, object, frame))}</strong></li>)}</ul>
      <p><strong>Question frame: {observerNames[challenge.observer]}.</strong> What is the {observerNames[challenge.target]}’s velocity relative to the {observerNames[challenge.observer]}?</p>
      <div className="rm-controls" role="group" aria-label="Velocity answers">
        {choices.map(choice => <button key={choice} type="button" disabled={solved} onClick={() => choose(choice)}>{velocityAnswer(choice)}</button>)}
      </div>
      {answered !== null && <div className="rm-feedback" role="status">
        <p>{solved ? 'Correct! One new wheel section is lit.' : 'Not quite. Subtract the observer’s road velocity. Try another answer.'}</p>
        <MathBlock expression={`\\vec{v}_{${observerSymbols[challenge.target]}/${observerSymbols[challenge.observer]}}=\\vec{v}_{${observerSymbols[challenge.target]}/R}-\\vec{v}_{${observerSymbols[challenge.observer]}/R}=${answer}\\,\\mathrm{m/s}`} />
        <p>The {observerNames[challenge.target]} moves {answer === 0 ? 'at the same velocity as' : `${Math.abs(answer)} m/s ${answer > 0 ? 'right' : 'left'} relative to`} the {observerNames[challenge.observer]}. The selected observer stays stationary because its own velocity is subtracted from every object.</p>
      </div>}
      <div className="rm-controls">
        <button type="button" onClick={play}>Replay</button>
        {solved && !won && <button type="button" onClick={next}>Next Challenge</button>}
      </div>
      <div className={won ? 'rm-celebration' : 'rm-wheel'} aria-label={`Ferris wheel with ${count} of 5 sections lit`}>
        <svg viewBox="0 0 200 180" width="180" role="img" aria-label="Carnival Ferris wheel">
          {won && <g className="rm-fireworks" aria-hidden="true">{[25, 100, 175].map((cx, index) => <g key={cx} transform={`translate(${cx} ${index % 2 ? 12 : 38})`} stroke={index % 2 ? '#a855f7' : '#f59e0b'} strokeWidth="3"><path d="M-12 0 H12 M0 -12 V12 M-9 -9 L9 9 M-9 9 L9 -9" /></g>)}</g>}
          <path d="M70 170 L100 85 L130 170" stroke="#64748b" strokeWidth="5" fill="none" />
          <g className={won ? 'rm-wheel-spin' : undefined} style={{ transformOrigin: '100px 85px' }}>
            <circle cx="100" cy="85" r="65" stroke="#64748b" strokeWidth="3" fill="none" />
            {[0, 1, 2, 3, 4].map(index => { const angle = index * Math.PI * 2 / 5 - Math.PI / 2; const cx = 100 + Math.cos(angle) * 65; const cy = 85 + Math.sin(angle) * 65; return <g key={index}><line x1="100" y1="85" x2={cx} y2={cy} stroke={index < count ? '#f59e0b' : '#94a3b8'} strokeWidth="5" /><circle cx={cx} cy={cy} r="13" fill={index < count ? '#fbbf24' : '#cbd5e1'} /></g>; })}
          </g>
        </svg>
        {won && <p role="status">🎆 Five lights! You mastered the reference frames! 🎆</p>}
      </div>
    </>}
  </section>;
}
