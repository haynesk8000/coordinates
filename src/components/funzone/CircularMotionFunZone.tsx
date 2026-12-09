import { useEffect, useState } from 'react';
import { Orbit } from 'lucide-react';
import { SatelliteOrbitGame } from './SatelliteOrbitGame';
import { circularCompletionKey, circularGameIds, completeCircularChallenge, orbitalPlanetKey, readCircularCompletion, type CircularGameId } from '../../progress/circularCompletion';
import type { PlanetId } from '../../physics/satelliteOrbitGame';
import { planetImages } from '../../data/planetImages';
import { writeProgress } from '../../progress/storage';
import { GameSelectorNav, type GameMeta, type Stats } from './FunZoneShared';

const games: GameMeta<CircularGameId>[] = [
  { id: 'satellite-orbit', title: 'Orbital Challenge', tagline: 'Calculate planetary orbits', skill: 'Gravity and circular orbits', icon: Orbit, color: 'blue', showDifficulty: false },
];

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
    <section className="fun-zone-hero"><div><p className="eyebrow">Circular motion arcade · 1 game</p><h2>Make circular motion work for you</h2>
      <p>Build, calculate and experiment at your own pace. Orbital Challenge has five different challenges; every successful challenge earns 20% completion. Replay and retry freely.</p>
      <p>Completion is saved to your account in this browser. Restart resets controls while keeping earned progress. Switching away pauses playback.</p></div></section>
    <GameSelectorNav games={games} activeGame={active} onSelect={select} allStats={stats} formatScore={(score) => `${score.correct * 20}%`} />
    {visited.map((id) => {
      return <div key={id} hidden={active !== id}>
        <div className="rm-run-bar cm-run-bar"><label>{games.find((game) => game.id === id)!.title} completion: <strong>{completed[id].length * 20}%</strong><progress max={5} value={completed[id].length} aria-label={`${games.find((game) => game.id === id)!.title} completion`} /></label>
          <button type="button" onClick={() => setRestarts((current) => ({ ...current, [id]: (current[id] ?? 0) + 1 }))}>Restart</button></div>
        <SatelliteOrbitGame key={restarts[id] ?? 0} completed={completed[id]} active={visible && active === id} selectedPlanet={selectedPlanet} onPlanetChange={setSelectedPlanet} onComplete={(challenge) => setCompleted((current) => completeCircularChallenge(current, id, challenge))} />
      </div>;
    })}
  </div>;
}
