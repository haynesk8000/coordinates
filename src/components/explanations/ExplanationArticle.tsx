import { type ReactNode } from 'react';
import { MathBlock } from '../MathBlock';

type ExplanationSection = { id: string; title: string; body: ReactNode };

export function ExplanationArticle({ id, heading, summary, sections }: {
  id: string;
  heading: string;
  summary: string;
  sections: ExplanationSection[];
}) {
  return <article className="explanation-article" aria-labelledby={`${id}-explanation-title`}>
    <header className="panel reason-panel">
      <p className="eyebrow">Concepts, equations, and worked examples</p>
      <h2 id={`${id}-explanation-title`}>{heading}</h2>
      <p>{summary}</p>
      <nav aria-label={`${heading} sections`} className="explanation-navigation">
        {sections.map((section) => <a key={section.id} href={`#${id}-explain-${section.id}`}>{section.title}</a>)}
      </nav>
    </header>
    {sections.map((section) => <section key={section.id} id={`${id}-explain-${section.id}`} className="panel explanation-section" aria-labelledby={`${id}-explain-${section.id}-title`}>
      <h3 id={`${id}-explain-${section.id}-title`}>{section.title}</h3>
      {section.body}
    </section>)}
  </article>;
}

export function Equation({ expression, label }: { expression: string; label: string }) {
  return <div className="explanation-equation" tabIndex={0}>
    <MathBlock expression={expression} block label={label} />
  </div>;
}
