import { memo, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Gauge, Play, RotateCcw, Rocket, Waypoints } from 'lucide-react';
import { equalTimeSamples, generateChallenge, motionAtTime, motionFacingAtTime, sampleMotion, type MotionProfile, type MovingObject } from '../../physics/motionChallengeGames';
import { MovingMotionObject } from './MovingMotionObject';
import { FunZoneHero, GameSelectorNav, GameShell, useFunZoneStats, type ActivityProps, type GameMeta } from './FunZoneShared';

type GameId = 'oil-strike' | 'rocket-rescue' | 'acceleration-celebration';
const gameIds: GameId[] = ['oil-strike', 'rocket-rescue', 'acceleration-celebration'];
const games: GameMeta<GameId>[] = [
  { id: 'oil-strike', title: 'Oil Strike! — Match the Motion', tagline: 'Match equal-time dots', skill: 'Motion diagrams', icon: Waypoints, color: 'gold', showDifficulty: false },
  { id: 'rocket-rescue', title: 'Rocket Rescue — Match the Synchronized Graphs', tagline: 'Connect position and velocity', skill: 'Synchronized graphs', icon: Rocket, color: 'purple', showDifficulty: false },
  { id: 'acceleration-celebration', title: 'Acceleration Celebration — Power the Carnival', tagline: 'Read acceleration over time', skill: 'Acceleration graphs', icon: Gauge, color: 'green', showDifficulty: false },
];
const number = (value: number) => Number(value.toFixed(2)).toString();

const MotionReplay = memo(function MotionReplay({ motion, object, replay, active }: { motion: MotionProfile; object: MovingObject; replay: number; active: boolean }) {
  const [time, setTime] = useState(0);
  useEffect(() => {
    if (!active) return;
    let frame = 0;
    let start: number | undefined;
    setTime(0);
    const animate = (now: number) => {
      start ??= now;
      const next = Math.min(motion.duration, (now - start) / 1000);
      setTime(next);
      if (next < motion.duration) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [motion, replay, active]);
  const [minimum, maximum] = useMemo(() => {
    const positions = sampleMotion(motion).map((sample) => sample.position);
    return [Math.min(0, ...positions), Math.max(1, ...positions)];
  }, [motion]);
  const state = motionAtTime(motion, time);
  const facing = motionFacingAtTime(motion, time) === 1 ? 'right' : 'left';
  const x = 65 + (state.position - minimum) / (maximum - minimum) * 590;
  return <figure className="mc-replay">
    <svg viewBox="0 0 720 155" role="img" aria-label={`${object.name} moving horizontally, facing ${facing}; rightward is positive`}>
      <rect width="720" height="155" rx="12" fill="#eef8ff" />
      <path d="M35 101H685" stroke="#849daf" strokeWidth="4" />
      <text x="25" y="27">Watch the {object.name.toLowerCase()}</text><text x="695" y="27" textAnchor="end">t = {number(time)} / {motion.duration} s</text>
      <MovingMotionObject objectId={object.id} name={object.name} x={x} facing={facing} />
      {[minimum, 0, maximum].filter((value, index, values) => values.indexOf(value) === index).map((position) => {
        const tickX = 65 + (position - minimum) / (maximum - minimum) * 590;
        return <g key={position}><line x1={tickX} x2={tickX} y1="98" y2="107" stroke="#496477" /><text x={tickX} y="125" textAnchor="middle">{number(position)} m</text></g>;
      })}<text x="685" y="148" textAnchor="end">Rightward is positive (+)</text>
    </svg>
    <figcaption><strong>{object.name} · {number(time)} / {motion.duration} s.</strong> Rightward is positive (+). Replay as often as you like before choosing.</figcaption>
  </figure>;
});

const DotChoice = memo(function DotChoice({ motion, extent }: { motion: MotionProfile; extent: [number, number] }) {
  const samples = equalTimeSamples(motion, 6);
  const marker = `mc-dot-${useId().replace(/:/g, '')}`;
  const x = (position: number) => 62 + (position - extent[0]) / (extent[1] - extent[0]) * 270;
  return <svg viewBox="0 0 360 248" role="img" aria-label={`Equal-time motion diagram from 0 to ${motion.duration} seconds; rows show time in seconds`}>
    <defs><marker id={marker} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#176584" /></marker></defs>
    <text x="10" y="17">Time (s) ↓ · position →</text>
    {samples.map((sample, index) => {
      const y = 35 + index * 27;
      const arrow = Math.abs(sample.velocity) < .01 ? 0 : Math.sign(sample.velocity) * Math.min(22, 6 + Math.abs(sample.velocity) * 2);
      return <g key={index}><text x="8" y={y + 4}>{number(sample.time)}</text><line x1="52" x2="338" y1={y} y2={y} stroke="#e2eaf0" /><circle cx={x(sample.position)} cy={y} r="4" fill="#176584" />{arrow !== 0 && <line x1={x(sample.position)} x2={x(sample.position) + arrow} y1={y} y2={y} stroke="#176584" strokeWidth="2" markerEnd={`url(#${marker})`} />}</g>;
    })}
    <line x1="62" x2="332" y1="225" y2="225" stroke="#496477" />
    {[extent[0], 0, extent[1]].filter((value, index, values) => values.indexOf(value) === index && (value === 0 || Math.abs(x(value) - x(0)) >= 38)).map((value) => <text key={value} x={x(value)} y="242" textAnchor="middle">{number(value)} m</text>)}
  </svg>;
});

type GraphKey = 'position' | 'velocity' | 'acceleration';
const GraphChoice = memo(function GraphChoice({ motion, acceleration, ranges }: { motion: MotionProfile; acceleration: boolean; ranges: Record<GraphKey, [number, number]> }) {
  const keys: GraphKey[] = acceleration ? ['acceleration'] : ['position', 'velocity'];
  return <svg viewBox={`0 0 360 ${acceleration ? 180 : 355}`} role="img" aria-label={acceleration ? 'Acceleration versus time graph' : 'Position versus time on top; velocity versus time below'}>
    {keys.map((key, index) => {
      const top = 30 + index * 165;
      const [minimum, maximum] = ranges[key];
      const x = (time: number) => 63 + time / motion.duration * 270;
      const y = (value: number) => top + 90 - (value - minimum) / (maximum - minimum) * 90;
      let path: string;
      if (key === 'acceleration') {
        let time = 0;
        path = motion.stages.map((stage, i) => {
          const part = `${i === 0 ? 'M' : 'L'} ${x(time)} ${y(stage.acceleration)} L ${x(time + stage.duration)} ${y(stage.acceleration)}`;
          time += stage.duration;
          return part;
        }).join(' ');
      } else path = sampleMotion(motion).map((sample, i) => `${i ? 'L' : 'M'} ${x(sample.time)} ${y(sample[key])}`).join(' ');
      const name = key === 'position' ? 'x(t) · position (m)' : key === 'velocity' ? 'v(t) · velocity (m/s)' : 'a(t) · acceleration (m/s²)';
      return <g key={key}>
        <text x="63" y={top - 12}>{name}</text>
        <path d={`M63 ${top} V${top + 90} H333`} fill="none" stroke="#7890a3" />
        <line x1="63" x2="333" y1={y(0)} y2={y(0)} stroke="#496477" strokeDasharray="4 3" />
        {[minimum, 0, maximum].filter((v, i, values) => values.indexOf(v) === i && (v === 0 || Math.abs(y(v) - y(0)) >= 16)).map((value) => <text key={value} x="55" y={y(value) + 4} textAnchor="end">{number(value)}</text>)}
        <path d={path} fill="none" stroke={key === 'position' ? '#1c7891' : key === 'velocity' ? '#7847a5' : '#b44f24'} strokeWidth="3" />
        <text x="63" y={top + 108} textAnchor="middle">0</text><text x="333" y={top + 108} textAnchor="middle">{motion.duration}</text><text x="198" y={top + 126} textAnchor="middle">Time (s)</text>
      </g>;
    })}
  </svg>;
});

const ProgressScene = memo(function ProgressScene({ game, fill }: { game: GameId; fill: number }) {
  const won = fill === 100;
  const label = game === 'oil-strike' ? 'Oil pipe fill' : game === 'rocket-rescue' ? 'Rocket fuel' : 'Carnival power';
  const clip = `mc-meter-${useId().replace(/:/g, '')}`;
  return <div className={`mc-progress-scene ${won ? 'mc-won' : ''}`}>
    <svg viewBox="0 0 280 235" role="img" aria-label={`${label}: ${fill}%${won ? ', victory animation' : ''}`}>
      <defs><clipPath id={clip}><rect x="129" y="40" width="22" height="161" rx="3" /></clipPath></defs>
      {game === 'oil-strike' ? <>
        <path d="M61 205L116 24H164L219 205M76 155H204M90 112H190M102 70H178M76 155L190 112M90 112L178 70M76 155L216 205M204 155L64 205" fill="none" stroke="#775841" strokeWidth="7" />
        <rect x="125" y="36" width="30" height="169" rx="4" fill="#fff" stroke="#3b4d5b" strokeWidth="4" />
        <rect x="129" y={201 - fill * 1.61} width="22" height={fill * 1.61} fill="#343441" clipPath={`url(#${clip})`} className="mc-liquid" />
        <path d="M22 207H258" stroke="#775841" strokeWidth="6" />
        {won && <g className="mc-oil-gush"><path d="M140 38Q100 -10 81 24M140 38Q183 -10 204 22M140 38V4" fill="none" stroke="#343441" strokeWidth="9" strokeLinecap="round" /><circle cx="73" cy="40" r="5" /><circle cx="212" cy="40" r="6" /></g>}
      </> : game === 'rocket-rescue' ? <g className="mc-rocket">
        <path d="M102 175L78 199V145L102 112M178 175L202 199V145L178 112" fill="#d6544e" />
        <path d="M102 181V78Q102 35 140 14Q178 35 178 78V181Z" fill="#edf1f8" stroke="#3e5576" strokeWidth="4" />
        <rect x="125" y="36" width="30" height="169" rx="4" fill="#fff" stroke="#3e5576" strokeWidth="4" />
        <rect x="129" y={201 - fill * 1.61} width="22" height={fill * 1.61} fill="#8f5fc0" clipPath={`url(#${clip})`} className="mc-liquid" />
        {won && <path className="mc-flame" d="M118 207L140 234L162 207" fill="#ffb43e" />}
      </g> : <>
        <path d="M147 119L102 218H192ZM51 163H85L113 152" fill="none" stroke="#73879c" strokeWidth="5" />
        <g className="mc-wheel">
          <circle cx="147" cy="108" r="74" fill="#f1f7ff" stroke="#78509a" strokeWidth="5" />
          {Array.from({ length: 8 }, (_, i) => { const angle = i * Math.PI / 4; const x = 147 + Math.cos(angle) * 74; const y = 108 + Math.sin(angle) * 74; return <g key={i}><line x1="147" y1="108" x2={x} y2={y} stroke="#9e7bb5" strokeWidth="2" /><circle cx={x} cy={y} r="9" fill={['#ef725c', '#e7bb38', '#52b29a', '#6d90d3'][i % 4]} className="mc-wheel-light" /></g>; })}
          <circle cx="147" cy="108" r="8" fill="#78509a" />
        </g>
        <rect x="21" y="73" width="28" height="130" rx="4" fill="#fff" stroke="#42677d" strokeWidth="3" /><rect x="25" y={199 - fill * 1.22} width="20" height={fill * 1.22} fill="#39a889" className="mc-liquid" />
        {won && <g className="mc-fireworks" strokeWidth="3">{[0, 1, 2].map((n) => <g key={n} transform={`translate(${45 + n * 92} ${24 + n % 2 * 15})`} stroke={['#d44d74', '#f4b52d', '#277fbb'][n]}><path d="M-14 0H-5M5 0H14M0 -14V-5M0 5V14M-10 -10L-4 -4M4 4L10 10M-10 10L-4 4M4 -4L10 -10" /></g>)}</g>}
      </>}
    </svg>
    <label>{label}: <strong>{fill}%</strong><progress max="100" value={fill} aria-label={label} /></label>
    <p>Correct +20% · Incorrect −20%<br />Five net correct answers fill the meter.</p>
  </div>;
});

function MotionGame({ game, active, ...props }: ActivityProps & { game: GameId; active: boolean }) {
  const meta = games.find((entry) => entry.id === game)!;
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1_000_000));
  const [round, setRound] = useState(0);
  const [challenge, setChallenge] = useState(() => generateChallenge(0, seed));
  const [selection, setSelection] = useState<number | null>(null);
  const [result, setResult] = useState<boolean | null>(null);
  const [fill, setFill] = useState(0);
  const [replay, setReplay] = useState(0);
  const submitted = useRef(false);
  const won = fill === 100;
  const previewIndex = result !== null ? challenge.correctIndex : selection;
  const previewTitle = previewIndex === null ? '' : `${result !== null ? 'Correct' : 'Selected'} answer ${String.fromCharCode(65 + previewIndex)} · enlarged view`;
  const ranges = useMemo(() => {
    const allSamples = challenge.options.flatMap((motion) => sampleMotion(motion));
    return Object.fromEntries((['position', 'velocity', 'acceleration'] as const).map((key) => {
      const values = allSamples.map((sample) => sample[key]);
      return [key, [Math.floor(Math.min(-1, ...values)), Math.ceil(Math.max(1, ...values))]];
    })) as Record<GraphKey, [number, number]>;
  }, [challenge]);
  const submit = () => {
    if (selection === null || submitted.current || won) return;
    submitted.current = true;
    const correct = selection === challenge.correctIndex;
    setResult(correct);
    setFill((current) => Math.max(0, Math.min(100, current + (correct ? 20 : -20))));
    props.onResult(correct);
  };
  const next = () => {
    const nextRound = round + 1;
    setRound(nextRound);
    setChallenge(generateChallenge(nextRound, seed));
    setSelection(null); setResult(null); submitted.current = false;
  };
  const restart = () => {
    const nextSeed = seed + 1;
    setSeed(nextSeed); setFill(0); setRound(0); setChallenge(generateChallenge(0, nextSeed));
    setSelection(null); setResult(null); setReplay((current) => current + 1); submitted.current = false;
  };
  const instructions = game === 'oil-strike'
    ? 'Watch the complete six-second motion, then choose its equal-time motion diagram from 0–6 s. Rows step downward in time; compare horizontal dot positions and direction arrows.'
    : game === 'rocket-rescue'
      ? 'Watch the moving object, then choose the matching graph pair: position x(t) above velocity v(t). Their time axes align. Position slope gives velocity.'
      : 'Watch the moving object, then choose its acceleration a(t) graph. Positive means acceleration to the right; negative means acceleration to the left, even when the object speeds up going left.';
  return <GameShell {...props} title={meta.title} headingId={`${game}-heading`} instructions={instructions} icon={meta.icon} color={meta.color} skill={meta.skill} difficulty={0} showDifficulty={false}>
    <div className="mc-stage"><div><MotionReplay motion={challenge.motion} object={challenge.object} replay={replay} active={active} /><div className="mc-controls"><button type="button" onClick={() => setReplay((current) => current + 1)}><Play size={17} aria-hidden="true" /> Replay motion</button><button type="button" onClick={restart}><RotateCcw size={17} aria-hidden="true" /> Restart game</button><span>Question {round + 1}</span></div></div><ProgressScene game={game} fill={fill} /></div>
    {won && <div className="mc-victory" role="status"><strong>Victory!</strong> {game === 'oil-strike' ? 'You struck oil! The full pipe is gushing.' : game === 'rocket-rescue' ? 'Fuel is full — rescue rocket launching!' : 'Full power! The carnival is celebrating with lights and fireworks.'} Restart to play again.</div>}
    <p className="fun-prompt">{game === 'oil-strike' ? 'Which equal-time motion diagram matches?' : game === 'rocket-rescue' ? 'Which synchronized graph pair matches?' : 'Which acceleration–time graph matches?'} Rightward is positive.</p>
    {game === 'oil-strike' && <p>Dots are {number(challenge.motion.duration / 6)} s apart. Time labels 0–6 s cover the complete animation; arrows show velocity. Every choice uses the same position scale.</p>}
    <p className="mc-choices-hint">Select an answer to see its enlarged diagram below.</p>
    <div className="mc-choices" role="group" aria-label="Answer choices">
      {challenge.options.map((motion, index) => <button key={`${round}-${index}`} type="button" aria-label={`Answer ${String.fromCharCode(65 + index)}`} aria-pressed={selection === index} disabled={result !== null || won} className={`${selection === index ? 'selected' : ''} ${result !== null && index === challenge.correctIndex ? 'mc-correct' : ''}`} onClick={() => setSelection(index)}>
        <strong><span className="mc-answer-word">Answer </span>{String.fromCharCode(65 + index)}{result !== null && index === challenge.correctIndex && <span className="mc-answer-correct"> · Correct answer</span>}</strong>
        {game === 'oil-strike' ? <DotChoice motion={motion} extent={ranges.position} /> : <GraphChoice motion={motion} acceleration={game === 'acceleration-celebration'} ranges={ranges} />}
      </button>)}
    </div>
    {previewIndex !== null && <figure className="mc-choice-preview" aria-label={previewTitle}>
      <figcaption>{previewTitle}</figcaption>
      {game === 'oil-strike' ? <DotChoice motion={challenge.options[previewIndex]} extent={ranges.position} /> : <GraphChoice motion={challenge.options[previewIndex]} acceleration={game === 'acceleration-celebration'} ranges={ranges} />}
    </figure>}
    <button className="mc-check" type="button" disabled={selection === null || result !== null || won} onClick={submit}>Check answer</button>
    {result !== null && <div className={`fun-feedback ${result ? 'correct' : 'incorrect'}`} role="status"><div><strong>{result ? 'Correct!' : 'Not quite.'} Answer {String.fromCharCode(65 + challenge.correctIndex)} matches.</strong><p>{challenge.motion.explanation} {game === 'oil-strike' ? 'Wider horizontal dot spacing means greater speed; follow the one-second samples from 0–6 s through direction changes.' : game === 'rocket-rescue' ? 'The slope of x(t) equals v(t); a negative v(t) means leftward motion.' : 'Acceleration is the slope of velocity. Negative acceleration slows rightward motion, then speeds up leftward motion after a reversal.'}</p></div>{!won && <button type="button" onClick={next}>Next question</button>}</div>}
  </GameShell>;
}

export function MotionDiagramFunZone() {
  const [activeGame, setActiveGame] = useState<GameId>('oil-strike');
  const { allStats, recordResult } = useFunZoneStats('physics-motion-lab-motion-diagrams-funzone-v1', gameIds);
  const totalCorrect = gameIds.reduce((sum, id) => sum + allStats[id].correct, 0);
  const totalAttempts = gameIds.reduce((sum, id) => sum + allStats[id].attempts, 0);
  return <div className="fun-zone-layout motion-arcade motion-challenge-arcade">
    <FunZoneHero eyebrow="Motion Arcade • 3 games" totalCorrect={totalCorrect} totalAttempts={totalAttempts} description="Match moving objects to diagrams and graphs. Fill the oil pipe, fuel a rescue rocket, and power a carnival. Your scores are saved in this browser." override="auto" onOverrideChange={() => {}} showDifficulty={false} />
    <GameSelectorNav games={games} activeGame={activeGame} onSelect={setActiveGame} allStats={allStats} />
    {gameIds.map((id) => <div key={id} hidden={id !== activeGame}><MotionGame game={id} active={id === activeGame} stats={allStats[id]} override="auto" onResult={(correct) => recordResult(id, correct)} /></div>)}
  </div>;
}
