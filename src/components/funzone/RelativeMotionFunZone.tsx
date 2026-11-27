import { useState } from 'react';
import { Anchor, Bus, Plane, Rocket, TrainFront } from 'lucide-react';
import { GameSelectorNav, useFunZoneStats, type GameMeta } from './FunZoneShared';
import { RiverRescue, SkyDelivery } from './RelativeTravelGames';
import { CatchTrainGame, SpaceDockingGame } from './RelativeTrainDockGames';
import { WhoseMotionGame } from './RelativeObserverGame';

type GameId = 'river-rescue' | 'sky-delivery' | 'catch-train' | 'space-docking' | 'whose-motion';
const games: GameMeta<GameId>[] = [
  { id: 'river-rescue', title: 'River Rescue', tagline: 'Steer across a current', skill: 'Velocity addition', icon: Anchor, color: 'blue', showDifficulty: false },
  { id: 'sky-delivery', title: 'Sky Delivery', tagline: 'Navigate through the wind', skill: 'Heading and ground track', icon: Plane, color: 'gold', showDifficulty: false },
  { id: 'catch-train', title: 'Catch That Train!', tagline: 'Meet at the transfer point', skill: 'Relative velocity', icon: TrainFront, color: 'green', showDifficulty: false },
  { id: 'space-docking', title: 'Space Docking Academy', tagline: 'Match position and velocity', skill: 'Safe docking', icon: Rocket, color: 'purple', showDifficulty: false },
  { id: 'whose-motion', title: 'Whose Motion Is It?', tagline: 'See through another observer’s eyes', skill: 'Reference frames', icon: Bus, color: 'blue', showDifficulty: false },
];
const gameIds = games.map((game) => game.id);
const components = { 'river-rescue': RiverRescue, 'sky-delivery': SkyDelivery, 'catch-train': CatchTrainGame, 'space-docking': SpaceDockingGame, 'whose-motion': WhoseMotionGame };

export function RelativeMotionFunZone() {
  const [active, setActive] = useState<GameId>('river-rescue');
  const [visited, setVisited] = useState<GameId[]>(['river-rescue']);
  const [restarts, setRestarts] = useState<Partial<Record<GameId, number>>>({});
  const { allStats, recordResult } = useFunZoneStats('physics-motion-lab-relative-motion-funzone-v1', gameIds);
  const select = (id: GameId) => { setActive(id); setVisited((current) => current.includes(id) ? current : [...current, id]); };
  return <div className="fun-zone-layout rm-zone">
    <section className="fun-zone-hero">
      <div><p className="eyebrow">Reference frame arcade · 5 games</p><h2>Motion depends on your observer</h2>
        <p>Complete five different challenges to win each game. Retry and replay freely; a completed challenge earns one point. Difficulty increases after each success.</p>
        <p>Points and attempts are saved in this browser. Restart begins a new five-challenge run; switching games keeps your current run.</p></div>
    </section>
    <GameSelectorNav games={games} activeGame={active} onSelect={select} allStats={allStats} />
    {visited.map((id) => {
      const Game = components[id];
      return <div key={id} hidden={active !== id}>
        <div className="rm-run-bar"><span>Saved: {allStats[id].correct} completed challenges · {allStats[id].attempts} attempts</span>
          <button type="button" onClick={() => setRestarts((current) => ({ ...current, [id]: (current[id] ?? 0) + 1 }))}>Restart</button></div>
        <Game key={restarts[id] ?? 0} onSuccess={() => recordResult(id, true)} onFailure={() => recordResult(id, false)} />
      </div>;
    })}
  </div>;
}
