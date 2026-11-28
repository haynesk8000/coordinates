import { useEffect, useState } from 'react';
import { Award, Compass, Gamepad2, Trophy } from 'lucide-react';
import { readProgressScores, formatPercentage } from '../progress/scoring';
import { PROGRESS_UPDATED_EVENT } from '../progress/storage';
import { physicsTopics } from './TopicSwitcher';

export function ProgressDashboard({ userName }: { userName: string }) {
  const [scores, setScores] = useState(() => readProgressScores(localStorage));
  useEffect(() => {
    const refresh = () => setScores(readProgressScores(localStorage));
    refresh();
    window.addEventListener(PROGRESS_UPDATED_EVENT, refresh);
    window.addEventListener('storage', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener(PROGRESS_UPDATED_EVENT, refresh);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  return (
    <section className="panel progress-dashboard" aria-labelledby="progress-dashboard-heading">
      <div className="panel-title"><Trophy aria-hidden="true" size={20} /><h2 id="progress-dashboard-heading">My Progress</h2></div>
      <div className="progress-summary">
        <div><strong className="progress-user-name">{userName}</strong><span>Your learning progress</span></div>
        <div><strong aria-label="Overall score">{formatPercentage(scores.percentage)}</strong><span>Overall score</span></div>
      </div>
      <p>Each learning tab contributes 20% of your overall score. Every scored activity has equal weight within its tab; unstarted activities count as 0%.</p>
      <div className="progress-grid">
        {scores.topics.map(({ id, activities, percentage }) => {
          const topic = physicsTopics.find(item => item.id === id)!;
          return <article key={id} className="progress-card" data-topic={id}>
            <h3>{topic.label}</h3>
            <p className="progress-topic-score">Tab score: <strong aria-label={`${topic.label} score`}>{formatPercentage(percentage)}</strong></p>
            <dl>{activities.map(activity => {
              const Icon = activity.rule.kind === 'completion' ? Compass : activity.rule.gameId ? Gamepad2 : Award;
              return <div key={activity.id} data-activity={activity.id}>
                <dt><Icon aria-hidden="true" size={15} /> {activity.label}</dt>
                <dd aria-label={`${activity.label} score`}>{formatPercentage(activity.percentage)}</dd>
              </div>;
            })}</dl>
          </article>;
        })}
      </div>
      <p className="history-note">Walkthroughs earn 100% when all steps are complete. Circular Motion games earn 20% for each distinct successful challenge. Quizzes and other games use correct answers or successful attempts divided by total attempts. Scores are rounded only for display. Your progress is saved to your account in this browser.</p>
    </section>
  );
}
