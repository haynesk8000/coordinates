import { useEffect, useState } from 'react';
import { Flag, Orbit, PackageOpen, Bot, FerrisWheel } from 'lucide-react';
import { SatelliteOrbitGame } from './SatelliteOrbitGame';
import { CarnivalWheelGame, RacewayCurveGame } from './CircularWheelRaceGames';
import { ReleaseRescueGame, SpinLabGame } from './CircularReleaseSpinGames';
import { circularCompletionKey, circularGameIds, completeCircularChallenge, orbitalPlanetKey, readCircularCompletion, type CircularGameId } from '../../progress/circularCompletion';
import type { PlanetId } from '../../physics/satelliteOrbitGame';
import { planetImages } from '../../data/planetImages';
import { writeProgress } from '../../progress/storage';
import { GameSelectorNav, type GameMeta, type Stats } from './FunZoneShared';

const games: GameMeta<CircularGameId>[] = [
  { id: 'satellite-orbit', title: 'Orbital Challenge', tagline: 'Calculate planetary orbits', skill: 'Gravity and circular orbits', icon: Orbit, color: 'blue', showDifficulty: false },
  { id: 'carnival-wheel', title: 'Carnival Wheel Commander', tagline: 'Configure the perfect ride', skill: 'Period, frequency and speed', icon: FerrisWheel, color: 'gold', showDifficulty: false },
  { id: 'raceway-curve', title: 'Raceway Curve Master', tagline: 'Find a safe winning speed', skill: 'Friction and inward acceleration', icon: Flag, color: 'coral', showDifficulty: false },
  { id: 'release-rescue', title: 'Release to Rescue', tagline: 'Deliver along a tangent', skill: 'Motion after release', icon: PackageOpen, color: 'green', showDifficulty: false },
  { id: 'spin-lab', title: 'Spin Lab Showdown', tagline: 'Compare two rotating robots', skill: 'Circular-motion relationships', icon: Bot, color: 'purple', showDifficulty: false },
];
const components = { 'satellite-orbit': SatelliteOrbitGame, 'carnival-wheel': CarnivalWheelGame, 'raceway-curve': RacewayCurveGame, 'release-rescue': ReleaseRescueGame, 'spin-lab': SpinLabGame };

export function CircularMotionFunZone({ active: visible = true }: { active?: boolean } = {}) {
  const [active, setActive] = useState<CircularGameId>('satellite-orbit');
  const [visited, setVisited] = useState<CircularGameId[]>(['satellite-orbit']);
  const [completed, setCompleted] = useState(readCircularCompletion);
  const [selectedPlanet, setSelectedPlanet] = useState<PlanetId>(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(orbitalPlanetKey) ?? '"mars"');
      if (typeof saved === 'string' && saved !== 'earth' && Object.prototype.hasOwnProperty.call(planetImages, saved)) return saved as PlanetId;
    } catch { /* Use Mars until the learner chooses another planet. */ }
    return 'mars';
  });
  const [restarts, setRestarts] = useState<Partial<Record<CircularGameId, number>>>({});
  useEffect(() => { writeProgress(circularCompletionKey, JSON.stringify(completed)); }, [completed]);
  useEffect(() => { writeProgress(orbitalPlanetKey, JSON.stringify(selectedPlanet)); }, [selectedPlanet]);
  const select = (id: CircularGameId) => { setActive(id); setVisited((current) => current.includes(id) ? current : [...current, id]); };
  const stats = Object.fromEntries(circularGameIds.map((id) => [id, { correct: completed[id].length, attempts: completed[id].length, streak: 0 }])) as Record<CircularGameId, Stats>;
  return <div className="fun-zone-layout rm-zone cm-zone">
    <section className="fun-zone-hero"><div><p className="eyebrow">Circular motion arcade · 5 games</p><h2>Make circular motion work for you</h2>
      <p>Build, calculate and experiment at your own pace. Each game has five different challenges; every successful challenge earns 20% completion. Replay and retry freely.</p>
      <p>Completion is saved to your account in this browser. Restart resets controls while keeping earned progress. Switching away pauses playback.</p></div></section>
    <GameSelectorNav games={games} activeGame={active} onSelect={select} allStats={stats} formatScore={(score) => `${score.correct * 20}%`} />
    {visited.map((id) => {
      const Game = components[id];
      return <div key={id} hidden={active !== id}>
        <div className="rm-run-bar cm-run-bar"><label>{games.find((game) => game.id === id)!.title} completion: <strong>{completed[id].length * 20}%</strong><progress max={5} value={completed[id].length} aria-label={`${games.find((game) => game.id === id)!.title} completion`} /></label>
          <button type="button" onClick={() => setRestarts((current) => ({ ...current, [id]: (current[id] ?? 0) + 1 }))}>Restart</button></div>
        {id === 'satellite-orbit'
          ? <SatelliteOrbitGame key={restarts[id] ?? 0} completed={completed[id]} active={visible && active === id} selectedPlanet={selectedPlanet} onPlanetChange={setSelectedPlanet} onComplete={(challenge) => setCompleted((current) => completeCircularChallenge(current, id, challenge))} />
          : <Game key={restarts[id] ?? 0} completed={completed[id]} active={visible && active === id} onComplete={(challenge) => setCompleted((current) => completeCircularChallenge(current, id, challenge))} />}
      </div>;
    })}
  </div>;
}
