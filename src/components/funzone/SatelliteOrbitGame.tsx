import { useEffect, useMemo, useRef, useState } from 'react';
import { MathBlock } from '../MathBlock';
import type { CircularGameProps } from './CircularGameShared';
import { planetImages, planetImageFrames } from '../../data/planetImages';
import { GRAVITATIONAL_CONSTANT, calculateOrbitalSpeed, circularSpeed, evaluateOrbitalAnswer, getOrbitalChallenge, illustrativeOutwardSpiral, planetOptions, planets, syncFeasibility, type PlanetId } from '../../physics/satelliteOrbitGame';

type Props = CircularGameProps & { selectedPlanet?: PlanetId; onPlanetChange?: (planet: PlanetId) => void };
type CalculatorResult = ReturnType<typeof calculateOrbitalSpeed>;
type AnswerResult = ReturnType<typeof evaluateOrbitalAnswer>;
const PLAYBACK_PERIOD = 6;
const number = (value: number, digits = 2) => value.toLocaleString('en-US', { maximumFractionDigits: digits });
const firstIncomplete = (completed: readonly number[]) => [0, 1, 2, 3, 4].find(id => !completed.includes(id)) ?? 0;
const scientific = (value: number) => { const [mantissa, exponent] = value.toExponential(4).split('e'); return `${mantissa}\\times10^{${Number(exponent)}}`; };

export function SatelliteOrbitGame({ completed, onComplete, active = true, selectedPlanet, onPlanetChange }: Props) {
  const [round, setRound] = useState(() => firstIncomplete(completed));
  const [localPlanet, setLocalPlanet] = useState<PlanetId>('mars');
  const planetId = selectedPlanet ?? localPlanet;
  const challenge = useMemo(() => getOrbitalChallenge(round, planetId), [round, planetId]);
  const planet = challenge?.planet ?? planets[planetId];
  const feasibility = syncFeasibility(planet);
  const [started, setStarted] = useState(false);
  const [answer, setAnswer] = useState('');
  const [mass, setMass] = useState(() => planet.mass.toExponential(5));
  const [radius, setRadius] = useState('');
  const [radiusUnit, setRadiusUnit] = useState<'km' | 'm'>('km');
  const [calculation, setCalculation] = useState<CalculatorResult | null>(null);
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [hint, setHint] = useState(false);
  const [syncExplanation, setSyncExplanation] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [run, setRun] = useState(0);
  const [localCompleted, setLocalCompleted] = useState<number[]>([]);
  const credited = useRef(new Set(completed));
  const clock = useRef(0);
  const replaying = useRef(false);
  const callback = useRef(onComplete); callback.current = onComplete;
  const done = [...new Set([...completed, ...localCompleted])];
  const completedRef = useRef(done); completedRef.current = done;

  useEffect(() => {
    setPlaying(false); clock.current = 0; setElapsed(0); setResult(null); setAnswer('');
    setMass(planet.mass.toExponential(5)); setRadius('');
    setRadiusUnit('km'); setCalculation(null); setZoom(1); setHint(false); setSyncExplanation(false);
  }, [challenge, planet]);

  useEffect(() => {
    if (!playing || !active || !challenge || !result || result.status === 'invalid') return;
    let frame = 0;
    let previous: number | undefined;
    const tick = (now: number) => {
      clock.current += previous === undefined ? 0 : (now - previous) / 1000;
      previous = now;
      const live = result.status === 'correct';
      if (!live) clock.current = Math.min(clock.current, PLAYBACK_PERIOD);
      setElapsed(clock.current);
      if (live && clock.current >= PLAYBACK_PERIOD && !replaying.current && !credited.current.has(round) && !completedRef.current.includes(round)) {
        credited.current.add(round);
        setLocalCompleted(current => [...new Set([...current, round])]);
        callback.current(round);
      }
      if (live || clock.current < PLAYBACK_PERIOD) frame = requestAnimationFrame(tick);
      else setPlaying(false);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, playing, result, challenge, round, run]);

  const resetAttempt = () => { setPlaying(false); setResult(null); clock.current = 0; setElapsed(0); };
  const launch = () => {
    if (!challenge) return;
    const evaluated = evaluateOrbitalAnswer(challenge, answer);
    setResult(evaluated); clock.current = 0; setElapsed(0); replaying.current = false;
    setRun(current => current + 1); setPlaying(evaluated.status !== 'invalid');
  };
  const replay = () => { replaying.current = true; clock.current = 0; setElapsed(0); setRun(current => current + 1); setPlaying(true); };
  const choosePlanet = (id: PlanetId) => { setLocalPlanet(id); onPlanetChange?.(id); resetAttempt(); };
  const next = () => { if (round < 4 && done.includes(round)) { resetAttempt(); setRound(round + 1); } };
  const changeRadiusUnit = (unit: 'km' | 'm') => {
    const value = Number(radius);
    if (radius.trim() && Number.isFinite(value)) setRadius(String(value * (unit === 'm' ? 1000 : .001)));
    setRadiusUnit(unit); setCalculation(null);
  };
  const correct = result?.status === 'correct';
  const failure = result?.status === 'low' || result?.status === 'high';
  const progress = Math.min(1, elapsed / PLAYBACK_PERIOD);
  const orbitalRadius = challenge?.orbitalRadius ?? planet.radius * 1.2;
  const fitRadius = planet.id === 'saturn' ? Math.max(orbitalRadius, 2.4 * planet.radius) : orbitalRadius;
  const scale = 210 * zoom / fitRadius;
  const planetPixels = planet.radius * scale;
  const orbitPixels = orbitalRadius * scale;
  const imageFrame = planetImageFrames[planet.id];
  const imageScale = planetPixels / imageFrame.bodyRadius;
  const direction = planet.siderealDirection;
  const point = (time: number) => {
    const fraction = time / PLAYBACK_PERIOD;
    if (result?.status === 'low') {
      const f = Math.min(1, fraction); const r = orbitalRadius - (orbitalRadius - planet.radius) * .98 * f;
      return { x: r * Math.cos(direction * 2 * Math.PI * f), y: r * Math.sin(direction * 2 * Math.PI * f), angle: -direction * 360 * f - direction * 90 };
    }
    if (result?.status === 'high') {
      return illustrativeOutwardSpiral({ orbitalRadius, progress: fraction, direction, exitRadius: Math.max(orbitalRadius * 1.1, (Math.hypot(300, 260) + 30) / (210 * .25 / fitRadius)) });
    }
    const angle = direction * 2 * Math.PI * fraction;
    return { x: orbitalRadius * Math.cos(angle), y: orbitalRadius * Math.sin(angle), angle: -angle * 180 / Math.PI - direction * 90 };
  };
  const position = point(elapsed);
  const trailStart = correct ? Math.max(0, elapsed - PLAYBACK_PERIOD) : 0;
  const trail = result && result.status !== 'invalid' ? Array.from({ length: 121 }, (_, index) => {
    const sample = point(trailStart + (elapsed - trailStart) * index / 120);
    return `${index ? 'L' : 'M'}${300 + sample.x * scale},${260 - sample.y * scale}`;
  }).join(' ') : '';
  const calculatorValidation = calculateOrbitalSpeed({ mass, radius, radiusUnit, planetRadius: planet.radius });
  const actualSpeed = challenge ? circularSpeed(planet.mass, challenge.orbitalRadius) : 0;
  const fullCompletion = [0, 1, 2, 3, 4].every(id => done.includes(id));

  return <section className="cm-game orbital-challenge-game" aria-label="Orbital Challenge game">
    <h3>Orbital Challenge</h3>
    <p>Calculate the tangential speed needed to maintain a circular orbit at the specified altitude. This is the speed once already at that radius, not the launch speed needed to reach it. Complete the five challenges in order; each earns 20%. Standard play is untimed.</p>
    <MathBlock block expression={String.raw`v_c=\sqrt{\frac{GM}{r}},\qquad r=R+h`} />
    <p>G = {GRAVITATIONAL_CONSTANT.toExponential(5)} m³ kg⁻¹ s⁻². M is planet mass; R is center-to-surface planet radius; h is altitude above the surface; r is center-to-spacecraft orbital radius. Gravity provides the inward centripetal force.</p>
    <p>For gas and ice giants, R is the equatorial 1-bar reference radius, not a hard surface. Surface altitude refers to that reference level.</p>
    {!started ? <button type="button" onClick={() => setStarted(true)}>Start</button> : <>
      <p><strong>Challenge {round + 1} of 5{challenge ? `: ${challenge.title}` : ': Synchronous orbit'}</strong> · Completed {done.length} / 5</p>
      <p className="cm-sequence">Sequence: Earth LEO → Earth GPS / MEO → Earth geosynchronous → another planet’s low orbit → its synchronous orbit. Each next challenge unlocks after a successful full revolution.</p>
      {round >= 3 && <label className="cm-planet-select">Challenge planet<select aria-label="Challenge planet" value={planetId} onChange={event => choosePlanet(event.target.value as PlanetId)}>{planetOptions.filter(item => item.id !== 'earth').map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
      {!challenge ? <div className="cm-feedback" role="status"><p>No viable synchronous orbit for {planet.name}. {feasibility.reason}</p><p>Sidereal rotation period: {number(planet.siderealPeriod)} s ({number(planet.siderealPeriod / 3600, 3)} hours). The required synchronous radius would be {number(feasibility.radius / 1000, 3)} km from the center. The perihelion Hill radius is {number(feasibility.hillRadius / 1000, 3)} km; this model’s conservative stability limit is {number(feasibility.stableLimit / 1000, 3)} km.</p><p>Choose a different planet for this final challenge. No impossible orbit is offered or credited.</p><figure><img src={planetImages[planet.id]} alt={planet.name} style={{ maxWidth: '180px', width: '100%' }} /><figcaption>{planet.name}: planet radius R = {number(planet.radius / 1000, 3)} km; mass {planet.mass.toExponential(5)} kg.</figcaption></figure></div> : <>
        <dl className="cm-orbital-facts">
          <div><dt>Planet</dt><dd>{planet.name}</dd></div>
          <div><dt>Planet mass M</dt><dd>{planet.mass.toExponential(5)} kg</dd></div>
          <div><dt>Planet radius R: center to surface</dt><dd>{number(planet.radius / 1000, 3)} km</dd></div>
          <div><dt>Altitude h: surface to spacecraft</dt><dd>{number(challenge.altitude / 1000, 3)} km</dd></div>
          <div><dt>Orbital radius r = R + h: center to spacecraft</dt><dd>{number(challenge.orbitalRadius / 1000, 3)} km</dd></div>
          <div><dt>Orbital-to-planet radius ratio r/R</dt><dd>{number(challenge.orbitalRadius / planet.radius, 4)}</dd></div>
        </dl>
        {challenge.synchronous && <div><p>Sidereal rotation period: {number(planet.siderealPeriod)} s ({number(planet.siderealPeriod / 3600, 3)} hours). The synchronous orbital period must match this; {direction < 0 ? 'this planet rotates retrograde, so the displayed synchronous orbit also runs retrograde.' : 'the displayed orbit follows the planet’s rotation.'}</p><button type="button" onClick={() => setSyncExplanation(value => !value)}>{syncExplanation ? 'Hide synchronous-radius explanation' : 'How is synchronous radius calculated?'}</button>{syncExplanation && <div className="cm-hint"><MathBlock block expression={String.raw`r_{\mathrm{sync}}=\sqrt[3]{\frac{GM T_{\mathrm{sid}}^2}{4\pi^2}}`} /><p>Set circular orbital period equal to the sidereal rotation period. The radius must lie above the surface, inside the planet’s stable orbital region, and outside obstructing dense rings.</p></div>}</div>}
        <section className="cm-calculator" aria-labelledby="orbital-calculator-title">
          <h4 id="orbital-calculator-title">Orbital speed calculator</h4>
          <p id="orbital-radius-description">Enter the orbital radius from the planet’s center, not just R or altitude h. Scientific notation such as 5.972e24 is accepted. Review the result, then type your answer separately.</p>
          <div className="cm-controls">
            <label>Planet mass M (kg)<input aria-label="Calculator planet mass (kg)" type="text" value={mass} onChange={event => { setMass(event.target.value); setCalculation(null); }} /></label>
            <label>Orbital radius r ({radiusUnit})<input aria-label="Calculator orbital radius" aria-describedby="orbital-radius-description" type="text" inputMode="decimal" value={radius} onChange={event => { setRadius(event.target.value); setCalculation(null); }} /></label>
            <label>Radius units<select aria-label="Calculator radius unit" value={radiusUnit} onChange={event => changeRadiusUnit(event.target.value as 'km' | 'm')}><option value="km">Kilometers (km)</option><option value="m">Meters (m)</option></select></label>
            <label>Gravitational constant G (m³ kg⁻¹ s⁻²)<input aria-label="Gravitational constant" type="text" readOnly value={GRAVITATIONAL_CONSTANT.toExponential(5)} /></label>
          </div>
          <button type="button" disabled={!calculatorValidation.ok} onClick={() => setCalculation(calculateOrbitalSpeed({ mass, radius, radiusUnit, planetRadius: planet.radius }))}>Calculate Speed</button>
          {radius.trim() && !calculatorValidation.ok && <p role="alert">{calculatorValidation.error}</p>}
          {calculation && (calculation.ok ? <div className="cm-calculator-result" role="status"><p>Calculated speed: <output aria-label="Calculated speed in meters per second">{number(calculation.speedMps, 3)} m/s</output></p><p><output aria-label="Calculated speed in miles per hour">{number(calculation.speedMph, 3)} mph</output></p><p>This calculator result has not been submitted as your answer.</p></div> : <p role="alert">{calculation.error}</p>)}
        </section>
        <div className="cm-controls"><label>Orbital speed answer (m/s)<input aria-label="Orbital speed answer (m/s)" type="number" min="0" step="any" value={answer} disabled={!!result && result.status !== 'invalid'} onChange={event => { setAnswer(event.target.value); if (result?.status === 'invalid') setResult(null); }} /></label><button type="button" onClick={launch} disabled={!!result && result.status !== 'invalid'}>Launch / Check Orbit</button><button type="button" onClick={() => setHint(value => !value)}>{hint ? 'Hide calculation hint' : 'Calculation hint'}</button>{result && result.status !== 'invalid' && <><button type="button" onClick={resetAttempt}>Retry</button><button type="button" onClick={replay}>Replay</button></>}{done.includes(round) && round < 4 && <button type="button" onClick={next}>Next Challenge</button>}</div>
        <p>Answer tolerance: ±{number(challenge.tolerance * 100)}% of the calculated circular speed, allowing reasonable rounding. Keep the answer in m/s.</p>
        {hint && <div className="cm-hint"><MathBlock block expression={`v_c=\\sqrt{\\frac{(${scientific(GRAVITATIONAL_CONSTANT)})(${scientific(planet.mass)})}{${scientific(challenge.orbitalRadius)}}}`} /><p>Convert r from kilometers to meters before substitution. Take the square root only after calculating GM/r; the calculator is available to check your arithmetic.</p></div>}
        {result && <div className="cm-feedback" role={result.status === 'invalid' ? 'alert' : 'status'}>
          {result.status === 'invalid' ? <p>{result.error ?? 'Enter a finite positive speed in m/s.'}</p> : result.status === 'correct' ? <><p>Correct speed! Your rounded answer is accepted. The spacecraft follows the target circle at the calculated circular speed {number(actualSpeed, 3)} m/s.</p><p>{done.includes(round) ? 'Challenge complete. The orbit continues until you advance, retry, or leave the activity.' : 'Observe one full target revolution to complete this challenge.'} Replay never awards duplicate credit.</p></> : <><p>{result.status === 'low' ? 'Speed too low. The inward spiral is an illustrative failure animation.' : 'Speed too high. The outward spiral is an illustrative failure animation.'}</p><p>These failure paths are illustrations, not integrated gravitational trajectories. An incorrect circular speed can produce an elliptical orbit. Exceeding circular speed does not automatically mean escape.</p></>}
        </div>}
        <div className="cm-controls" role="group" aria-label="Orbital diagram zoom"><button type="button" onClick={() => setZoom(value => Math.min(16, value * 1.6))} disabled={zoom >= 16}>Zoom in</button><button type="button" onClick={() => setZoom(value => Math.max(.25, value / 1.6))} disabled={zoom <= .25}>Zoom out</button><button type="button" onClick={() => setZoom(1)}>Fit planet and orbit</button></div>
        <p>Scale: {number(zoom * 100, 0)}% of fit view. Planet and target orbit always share the same scale; r/R = {number(challenge.orbitalRadius / planet.radius, 4)}.{zoom > 1 && ' Zoomed geometry may extend beyond the diagram; use Fit planet and orbit to show both.'}</p>
        <svg className="cm-scene cm-orbital-scene" viewBox="0 0 600 520" role="img" aria-label={`${planet.name} and target orbit at true relative scale; orbital radius measured from center`}>
          <rect width="600" height="520" rx="18" fill="#10243c" />
          <circle data-testid="orbital-target-circle" data-world-radius={orbitalRadius} cx="300" cy="260" r={orbitPixels} fill="none" stroke="#f8d56b" strokeWidth="2" strokeDasharray="7 5" />
          <image data-testid="orbital-planet-image" data-body-radius={planetPixels} href={planetImages[planet.id]} aria-label={`${planet.name} image`} x={300 - imageFrame.cx * imageScale} y={260 - imageFrame.cy * imageScale} width={imageFrame.width * imageScale} height={imageFrame.height * imageScale} style={{ mixBlendMode: 'screen' }} />
          <circle data-testid="orbital-planet-boundary" cx="300" cy="260" r={planetPixels} fill="none" stroke="white" strokeOpacity=".35" />
          <path d={trail} fill="none" stroke={failure ? '#fb923c' : '#6ee7b7'} strokeWidth="2.5" />
          <line x1="300" y1="260" x2={300 + planetPixels} y2="260" stroke="white" strokeWidth="2" />
          <line x1={300 + planetPixels} y1="260" x2={300 + orbitPixels} y2="260" stroke="#fb923c" strokeWidth="3" />
          <line x1="300" y1="290" x2={300 + orbitPixels} y2="290" stroke="#f8d56b" strokeDasharray="4 3" />
          <circle cx="300" cy="260" r="3" fill="white" />
          <g data-testid="orbital-spacecraft" transform={`translate(${300 + position.x * scale} ${260 - position.y * scale}) rotate(${position.angle})`}><path d="M-8-5L10 0L-8 5Z" fill="white" stroke="#f8d56b" /><path d="M-4-13V-5M-4 5V13" stroke="#93c5fd" strokeWidth="7" /></g>
          <text x="18" y="28" fill="white">{planet.name} · R, h and r share one physical scale</text>
          <text x="18" y="495" fill="white">White: R · Orange: h · Gold dashed: target r</text>
        </svg>
        <p>White line: planet radius R, from center to surface. Orange line: altitude h, surface to orbit. Gold line: orbital radius r, center to spacecraft. The satellite symbol is enlarged for visibility.</p>
        <p role="timer" aria-label="Orbital simulation timer">{failure ? 'Illustrative playback' : 'Circular simulation'}: {number(elapsed, 2)} playback s; {number(elapsed / PLAYBACK_PERIOD * challenge.targetPeriod, 1)} simulated s. One target period = {number(challenge.targetPeriod, 1)} simulated s in {PLAYBACK_PERIOD} playback s.{failure && ` Illustration ${number(progress * 100, 0)}% complete.`}</p>
        {!active && playing && <p>Animation paused while this activity is hidden; no offscreen progress is awarded.</p>}
      </>}
      {fullCompletion && <div className="cm-celebration" role="status"><h4>Orbital Challenge complete!</h4><p>Five distinct orbital challenges mastered. Your communication network is transmitting!</p><svg viewBox="0 0 300 80" role="img" aria-label="Celebrating communication network">{[0, 1, 2, 3, 4].map(id => <g key={id} transform={`translate(${30 + id * 60} 40)`} className="cm-celebrant"><circle r="10" fill="#38bdf8" /><circle r="17" fill="none" stroke="#8b5cf6"><animate attributeName="r" values="12;26;12" dur="2s" repeatCount="indefinite" /><animate attributeName="opacity" values="1;0;1" dur="2s" repeatCount="indefinite" /></circle></g>)}</svg></div>}
    </>}
  </section>;
}
