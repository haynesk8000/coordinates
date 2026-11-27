import { useRef, type KeyboardEvent } from 'react';

export const physicsTopics = [
  { id: 'coordinate-systems', label: 'Coordinate Systems' },
  { id: 'projectile-motion', label: 'Projectile Motion' },
  { id: 'motion-diagrams', label: 'Motion Diagrams' },
  { id: 'relative-motion', label: 'Relative Motion' },
  { id: 'uniform-circular-motion', label: 'Uniform Circular Motion' },
] as const;

export type PhysicsTopic = (typeof physicsTopics)[number]['id'];
export const mainTabs = [...physicsTopics, { id: 'my-progress', label: 'My Progress' }] as const;
export type MainTab = (typeof mainTabs)[number]['id'];

type Props = {
  topic: MainTab;
  onChange: (topic: MainTab) => void;
};

export const topicTabId = (topic: MainTab) => `topic-tab-${topic}`;

export const topicPanelId = (topic: MainTab) => `topic-panel-${topic}`;

export function TopicSwitcher({ topic, onChange }: Props) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | undefined;

    if (event.key === 'ArrowRight') nextIndex = (index + 1) % mainTabs.length;
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + mainTabs.length) % mainTabs.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = mainTabs.length - 1;
    if (nextIndex === undefined) return;

    event.preventDefault();
    const nextTopic = mainTabs[nextIndex];
    onChange(nextTopic.id);
    buttonRefs.current[nextIndex]?.focus();
  };

  return (
    <div className="topic-switcher" role="tablist" aria-label="Physics topics">
      {mainTabs.map((item, index) => (
        <button
          key={item.id}
          ref={(element) => {
            buttonRefs.current[index] = element;
          }}
          id={topicTabId(item.id)}
          type="button"
          role="tab"
          data-topic={item.id}
          aria-controls={topicPanelId(item.id)}
          aria-selected={topic === item.id}
          tabIndex={topic === item.id ? 0 : -1}
          className={topic === item.id ? 'active' : ''}
          onClick={() => onChange(item.id)}
          onKeyDown={(event) => handleKeyDown(event, index)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
