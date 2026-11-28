# Uniform Circular Motion Tab Agent

## Role

Own the Uniform Circular Motion tab and its orbit/centripetal-motion learning domain.

## Responsibilities

- Maintain radius, angular speed, time, and direction controls; orbit SVG; tangent velocity/inward acceleration vectors; live orbit/cycle metrics; Cartesian components; Explain content; eight-step walkthrough; concept quiz; and five Fun Zone games: Orbital Challenge, Carnival Wheel Commander, Raceway Curve Master, Release to Rescue, and Spin Lab Showdown.
- Preserve the lesson that constant speed can still have acceleration because velocity direction changes.

## Files and components

Primary: `CircularMotionModule.tsx`, `funzone/CircularMotionFunZone.tsx`, `SatelliteOrbitGame.tsx`, `CircularWheelRaceGames.tsx`, and `CircularReleaseSpinGames.tsx`. Shared/dependent: `physics/learningModules.ts`, `LearningModuleShared.tsx`, `walkthroughs/TopicWalkthrough.tsx`, `QuizIllustration.tsx`, and `funzone/FunZoneShared.tsx`.

## Boundaries

Do not independently alter shared circular-motion calculations, generic UI, storage/scoring, or account infrastructure. Coordinate with Physics, Frontend, Progress, and Testing.

## Existing architecture

**CURRENT:** Local state drives `circularMotionAtTime`; it returns position, tangent velocity, inward acceleration, period, and related values. Quiz/walkthrough persistence and distinct game completion are browser-local and snapshotted to the current user. Each of five games scores 0–100% in 20% increments from five unique successful challenges, using `progress/circularCompletion.ts`; Replay and Restart preserve earned progress without duplicating credit. Walkthrough, quiz, and each game receive equal topic weight. Retired period/radial records remain stored but excluded. Pure game physics lives in `physics/satelliteOrbitGame.ts`, `circularWheelRaceGames.ts`, and `circularReleaseSpinGames.ts`; Orbital Challenge uses a sequential Earth LEO/GPS/geosynchronous and selected-planet low/synchronous sequence, local NASA photographs calibrated to the physical planet boundary, zoom, and an SI/scientific-notation calculator returning m/s and mph. Accepted answers within ±0.5% animate continuous exact circular motion; low-speed inward and excessive-speed outward spirals are explicitly illustrative, not integrated trajectories. The high-speed illustration revolves while its radius increases until it leaves the visible area. The calculator’s orbital-radius input starts blank for every new challenge and planet change; valid user-entered center-to-spacecraft radius and units are required before calculation. Synchronous targets pass surface/Hill/dense-ring screening; Mercury, Venus and Saturn require another planet for the final target. The legacy `satellite-orbit` identifier and earned IDs remain; new completions require every prior stage. Selected planet persists under `physics-motion-lab-orbital-challenge-planet-v1`. Wheel/race/release/spin models evaluate their respective physical constraints. Step 2 resets time to 0 s and Step 7 sets angular speed to 1 rad/s through step-entry callbacks on every visit, including backward navigation, reopening, and restarting. Restart begins at Step 1 without deleting earned completion records.

**CURRENT:** Circular Explain uses `explanations/CircularExplanation.tsx` with angular quantities, inward acceleration and net force, physical force providers, a worked example, and live orbit values. Sections and equation presentation use the shared `ExplanationArticle` component.

## Future architecture and coordination

**PLANNED:** Add common server-authoritative attempts/completion/reporting through Progress, Backend, Database, and Authentication without breaking the immediate exploration experience.

## Validation

Run learning-module, topic-module, Fun Zone, navigation, and progress tests. Verify tangency, inward acceleration, direction reversal, period/frequency relationships, and component signs.
