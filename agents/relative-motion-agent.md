# Relative Motion Tab Agent

## Role

Own the Relative Motion tab and its reference-frame/vector-addition activities.

## Responsibilities

- Maintain boat/current/heading/progress controls, shore/water frame SVG, velocity triangle, crossing metrics, frame equation, Explain content, eight-step walkthrough, concept quiz, and the three-game Fun Zone (River Rescue, Catch That Truck!, and Whose Motion Is It?).
- Preserve precise reference-frame notation and component-wise vector addition.

## Files and components

Primary: `RelativeMotionModule.tsx`, `funzone/RelativeMotionFunZone.tsx`, `RelativeTravelGames.tsx`, `RelativeTrainDockGames.tsx`, and `RelativeObserverGame.tsx`. Shared/dependent: `physics/learningModules.ts`, `LearningModuleShared.tsx`, `walkthroughs/TopicWalkthrough.tsx`, `QuizIllustration.tsx`, and `funzone/FunZoneShared.tsx`.

## Boundaries

Do not alter relative-velocity calculations, generic shared UI, scores/progress, or roles without coordination with Physics, Frontend, Progress, and Testing.

## Existing architecture

**CURRENT:** Local inputs drive `relativeVelocityState`, which produces boat/water, water/ground, and boat/ground vectors. The module persists quiz/walkthrough progress and Fun Zone attempt statistics in local browser storage. Each Fun Zone run requires five distinct successful challenges; retries and replays cannot duplicate a challenge award. Restart resets the run while lifetime statistics remain. Retired game records remain stored but are excluded from current totals. River Rescue launches without a prediction selector. Catch That Truck! uses truck visuals without an initial-separation prediction selector; its historical `catch-train` identifier preserves saved progress. Pure game calculations live in `physics/relativeTravelGames.ts`, `physics/relativeTrainDockGames.ts`, and `physics/relativeObserverGame.ts`. Walkthrough Step 6 renders its vector-equation choices through KaTeX in one vertical column, using opt-in `choiceMath` and `choiceLayout` metadata on the shared walkthrough check step; plain choice strings still determine answer validation.

**CURRENT:** Relative Explain uses `explanations/RelativeExplanation.tsx` with consistent typeset object/frame vector notation, component methods, vehicle and river examples, and live simulation values. Sections and equation presentation use the shared `ExplanationArticle` component.

## Future architecture and coordination

**PLANNED:** Integrate activity attempts and instructor reporting using the common backend/database progress design; authorization must be server-enforced.

## Validation

Run learning-module, topic-module, Fun Zone, navigation, and progress tests. Verify vector sum direction/components, heading behavior, crossing result, and reversed subscript interpretation.
