import { useEffect, useState } from 'react';
import { LogOut } from 'lucide-react';
import { logout, syncProgress, type User } from './auth/authStore';
import { AuthScreen } from './components/AuthScreen';
import { CircularMotionModule } from './components/CircularMotionModule';
import { CoordinateSystemsModule } from './components/CoordinateSystemsModule';
import { MotionDiagramsModule } from './components/MotionDiagramsModule';
import { ProgressDashboard } from './components/ProgressDashboard';
import { ProjectileMotionModule } from './components/ProjectileMotionModule';
import { RelativeMotionModule } from './components/RelativeMotionModule';
import {
  physicsTopics,
  topicPanelId,
  topicTabId,
  TopicSwitcher,
  type PhysicsTopic,
  type MainTab,
} from './components/TopicSwitcher';

function App() {
  // Authentication deliberately begins as null: every fresh app visit starts
  // at Welcome, even when a valid remembered session exists.
  const [user, setUser] = useState<User | null>(null);
  const [topic, setTopic] = useState<MainTab>('coordinate-systems');

  useEffect(() => {
    if (!user) return;
    const synchronize = () => syncProgress();
    window.addEventListener('storage', synchronize);
    const timer = window.setInterval(synchronize, 5000);
    return () => { window.removeEventListener('storage', synchronize); window.clearInterval(timer); };
  }, [user]);

  if (!user) return <AuthScreen onAuthenticated={setUser} />;

  const renderModule = (topicId: PhysicsTopic) => {
    if (topicId === 'coordinate-systems') return <CoordinateSystemsModule />;
    if (topicId === 'projectile-motion') return <ProjectileMotionModule />;
    if (topicId === 'motion-diagrams') return <MotionDiagramsModule />;
    if (topicId === 'relative-motion') return <RelativeMotionModule />;
    return <CircularMotionModule active={topic === 'uniform-circular-motion'} />;
  };

  return (
    <div className="app-shell">
      <header className="site-header">
        <div>
          <p className="eyebrow">Interactive Physics</p>
          <h1>Physics Motion Lab</h1>
        </div>
        <div className="account-menu"><strong>{user.firstName} {user.lastName}</strong><button type="button" onClick={() => { logout(); setUser(null); }}><LogOut aria-hidden="true" size={17} /> Log out</button></div>
      </header>

      <TopicSwitcher topic={topic} onChange={setTopic} />

      <main className="topic-panels">
        {physicsTopics.map((item) => (
          <section
            key={item.id}
            id={topicPanelId(item.id)}
            className="topic-panel"
            data-topic={item.id}
            role="tabpanel"
            aria-labelledby={topicTabId(item.id)}
            hidden={topic !== item.id}
          >
            {renderModule(item.id)}
          </section>
        ))}
        <section id={topicPanelId('my-progress')} className="topic-panel" data-topic="my-progress" role="tabpanel" aria-labelledby={topicTabId('my-progress')} hidden={topic !== 'my-progress'}>
          {topic === 'my-progress' && <ProgressDashboard userName={`${user.firstName} ${user.lastName}`} />}
        </section>
      </main>
    </div>
  );
}

export default App;
