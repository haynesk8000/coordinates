# Motion Diagrams Tab Agent

## Role

Own the Motion Diagrams tab: multiple representations of one-dimensional motion, including continuous piecewise-accelerated Fun Zone motion.

## Responsibilities

- Maintain motion presets; velocity, acceleration, interval, and focus controls; equal-time SVG dots/arrows; synchronized position/velocity graphs; explanation; eight-step walkthrough; concept quiz; and three Fun Zone games.
- Preserve the interpretation that spacing indicates speed and graph slope indicates velocity/acceleration.

## Files and components

Primary: `MotionDiagramsModule.tsx`, `funzone/MotionDiagramFunZone.tsx`. Shared/dependent: `physics/learningModules.ts`, `LearningModuleShared.tsx`, `walkthroughs/TopicWalkthrough.tsx`, `QuizIllustration.tsx`, and `funzone/FunZoneShared.tsx`.

## Boundaries

Do not independently change linear-motion model functions, generic quiz/game storage, account/progress infrastructure, or global styles. Coordinate through Physics, Frontend, Progress, and Testing.

## Existing architecture

**CURRENT:** Local React state drives the Explore visualization; `linearMotionAtTime` generates its samples. The Fun Zone offers Oil Strike! (equal-time diagrams), Rocket Rescue (synchronized position/velocity graphs), and Acceleration Celebration (acceleration graphs), backed by pure models in `physics/motionChallengeGames.ts`. All three games share a moving-object collection and continuous piecewise-acceleration motion, replay, four answer choices, explanations, restart, and a meter that rises or falls by 20 percentage points per answer, bounded between empty and full. Reaching 100% triggers the corresponding victory animation. All four answer choices stay in one horizontal row across screen sizes; narrow layouts provide an enlarged view of the selected diagram or graph for reading its details.

**CURRENT:** Oil Strike! diagrams sample actual motion at one-second intervals from 0 through 6 seconds, including both endpoints. Row labels show elapsed seconds, matching the complete six-second replay in all answer choices and enlarged previews.

**CURRENT:** Replay objects use centered, directionally clear SVG artwork. Facing follows the sign of velocity and retains the most recent moving direction at rest, using the deterministic `motionFacingAtTime` helper; mirroring does not change the motion coordinates or artwork size.

**CURRENT:** Lifetime scores are browser-local. Retired game records remain stored but are excluded from active-game totals. Restart resets a run without deleting lifetime scores. Explore, Explain, Quiz, and walkthrough behavior remain unchanged.

**CURRENT:** Motion Diagrams Explain uses `explanations/MotionDiagramExplanation.tsx` with equal-time sampling, signed velocity/acceleration, graph connections, a turnaround example, and current Explore values. Sections and equation presentation use the shared `ExplanationArticle` component.

## Future architecture and coordination

**PLANNED:** Add standardized activity/reporting metadata with Progress/Backend/Database while retaining current activity IDs or explicit migrations.

## Validation

Run learning-module, topic-module, Fun Zone, navigation, progress dashboard, and relevant E2E tests. Manually confirm constant, speeding, slowing, and reversing representations remain consistent.
