# Implement Uniform Circular Motion Fun Zone Games

Implement the following five games within **Uniform Circular Motion → Fun Zone**. Match the application’s existing visual style, navigation, and controls.

## Shared Requirements

- Provide clear instructions describing each game’s goal, controls, and physics concepts.
- Include Start, Replay, Retry, Next Challenge, and Restart controls where appropriate.
- Use physically accurate calculations and animations.
- Display quantities with appropriate units. Distinguish radius from diameter and angular speed from tangential speed.
- Render equations with readable subscripts, fractions, and mathematical symbols.
- Use constant angular speed during circular-motion demonstrations unless the challenge explicitly involves adjusting it between attempts.
- Generate solvable challenges with achievable settings and appropriate numerical tolerances.
- Provide explanatory feedback after each attempt.
- Award progress once per completed challenge. Require five distinct successful challenges to win each game.
- Increase difficulty as players progress.
- Keep the standard mode untimed so students can calculate and experiment.
- Make controls and visualizations readable across supported screen sizes.

## 1. Satellite Orbit Challenge

### Goal

Place five satellites into circular orbits to build a communication network.

### Scene and Controls

- Display a planet, a satellite, and a dashed target circular orbit.
- Identify the planet’s mass and the orbital radius measured from the planet’s center.
- Position the satellite on the target circle.
- Let players adjust its initial tangential speed using a slider and numerical input.
- Provide an optional calculation hint.

### Gameplay

1. Present the planet and target orbital radius.
2. Let the player choose an initial tangential speed.
3. When the player selects **Launch**, animate the trajectory under gravity.
4. Evaluate how closely the trajectory follows the target circle over one target orbital period.
5. Award a successful deployment if the orbit stays within the defined tolerance.
6. Otherwise, explain how the selected speed affected the trajectory and allow a retry.

### Physics Requirements

Use:

\[
v_c=\sqrt{\frac{GM}{r}}
\]

- Define every variable and unit.
- Calculate gravitational acceleration toward the planet’s center as the satellite moves.
- Show physically consistent noncircular paths for incorrect speeds.
- Handle surface collisions and trajectories that leave the visible area.
- Distinguish simulated time from animation playback time.
- Explain that gravity provides the centripetal force.

### Progress and Difficulty

- Add one working satellite to the network after each success.
- Begin with guided calculations.
- Introduce different orbital radii and planet masses.
- After five deployments, animate the completed network transmitting signals.

## 2. Carnival Wheel Commander

### Goal

Configure a Ferris wheel to satisfy five ride specifications.

### Scene and Controls

- Display a Ferris wheel with one highlighted passenger car.
- Show a simulation timer and revolution counter.
- Let players adjust radius, angular speed, or both, depending on the challenge.
- Keep passenger cars upright as the wheel rotates.

### Gameplay

1. Present a target, such as:
   - Complete one revolution in 12 seconds.
   - Give a passenger a tangential speed of 3 m/s.
   - Complete four revolutions in 30 seconds.
2. Let the player enter the required settings.
3. When the player selects **Run**, animate the wheel at the selected constant angular speed.
4. Show elapsed simulation time and completed revolutions.
5. Compare the measured result with the target.
6. Provide a worked explanation and allow a retry if needed.

### Physics Requirements

Use:

\[
T=\frac{2\pi}{\omega},\qquad
f=\frac{1}{T},\qquad
v=\omega r
\]

Introduce conversions between radians per second and revolutions per minute in later challenges.

### Progress and Difficulty

- Illuminate one carnival section per success.
- Begin with period and revolution counting.
- Progress to tangential speed and unit conversions.
- After five successes, illuminate the entire carnival and play a celebration animation.

## 3. Raceway Curve Master

### Goal

Select speeds that allow a car to complete five circular tracks safely within specified lap times.

### Scene and Controls

- Show an overhead view of a flat circular track.
- Display track radius, car mass, maximum available static friction force, and the target maximum lap time.
- Let players choose the car’s speed.
- Show tangential velocity and inward acceleration arrows during circular motion.

### Gameplay

1. Present a track and its constraints.
2. Let the player select a speed.
3. When the player selects **Race**, animate the attempt.
4. Award success only if:
   - The car completes the lap without exceeding the available friction.
   - The lap time meets the stated target.
5. If the car is too slow, explain the lap-time result.
6. If the required inward force exceeds the friction limit, show the car departing from the circular path.
7. Compare required and available force, then allow a retry.

### Physics Requirements

Use:

\[
a_c=\frac{v^2}{r},\qquad
F_c=\frac{mv^2}{r},\qquad
T=\frac{2\pi r}{v}
\]

- Treat centripetal force as the required net inward force supplied by friction.
- Do not depict an outward force causing the skid.
- Generate lap-time targets that permit a valid range of safe speeds.

### Progress and Difficulty

- Award one track badge per success.
- Introduce tighter curves, lower friction limits, and more demanding achievable lap times.
- After five badges, display a championship trophy and celebration.

## 4. Release to Rescue

### Goal

Deliver five supply capsules by choosing the correct release point on a circular path.

### Scene and Controls

- Show an overhead rotating arm carrying a capsule on a frictionless horizontal surface.
- Place a rescue target outside the circular path.
- Indicate the rotation direction.
- Let players select and adjust a release point before starting.
- Provide optional tangent hints.

### Gameplay

1. Present the circular path and rescue target.
2. Let the player mark the predicted release point.
3. When the player selects **Run**, move the capsule around the circle at constant speed.
4. Release it automatically at the selected point.
5. Animate the capsule traveling along the straight tangent in its instantaneous direction of motion.
6. Leave a trail showing the circular and straight portions of the path.
7. Award a delivery if the capsule passes through the target.
8. After a miss, show the release-point tangent, explain the result, and allow a retry.

### Physics Requirements

- At release, preserve the capsule’s instantaneous tangential velocity.
- After release, maintain constant velocity because no net horizontal force acts.
- Ensure each target is reachable along a forward tangent for the selected rotation direction.
- Make clear that the capsule does not continue curving or travel radially outward.

### Progress and Difficulty

- Add supplies to a rescue station after each success.
- Begin with large targets and visible hints.
- Vary target positions and rotation direction, then reduce target size.
- Offer an optional manual-release mode with slow motion.
- After five deliveries, animate a rescue celebration.

## 5. Spin Lab Showdown

### Goal

Adjust two rotating platforms to satisfy five motion-comparison challenges.

### Scene and Controls

- Display two robots on separate rotating platforms.
- Label each robot’s distance from its platform’s center and the platform’s angular speed.
- Allow adjustment only of the quantities relevant to the current challenge.
- Show equal-time position markers during playback.

### Gameplay

1. Present a comparison challenge, such as:
   - Match tangential speeds using different angular speeds.
   - Give both robots the same period.
   - Make Robot A’s centripetal acceleration twice Robot B’s.
   - Double tangential speed while keeping angular speed unchanged.
2. Let the player adjust the permitted settings.
3. Ask for a brief prediction of the resulting comparison.
4. When the player selects **Spin**, animate both platforms simultaneously.
5. Reveal each robot’s tangential speed, period, and centripetal acceleration after submission.
6. Evaluate the requested relationship using numerical tolerances.
7. Explain the result and allow adjustments if needed.

### Physics Requirements

Use:

\[
v=\omega r,\qquad
T=\frac{2\pi}{\omega},\qquad
a_c=\omega^2r
\]

Explain how changing radius or angular speed affects each quantity, including the squared dependence of acceleration on angular speed.

### Progress and Difficulty

- Power one section of a robot dance floor per completed challenge.
- Begin with matching periods and speeds.
- Progress to acceleration ratios and proportional reasoning.
- After five successes, animate a robot dance celebration.

## Progress Tracking and Scoring

- Register each game as one scored activity on the Uniform Circular Motion tab.
- Track game completion as **0%, 20%, 40%, 60%, 80%, or 100%**, based on distinct successful challenges.
- Give each game the same weight as every other scored activity on that learning tab.
- Update **My Progress**, the Uniform Circular Motion score, and the overall score whenever progress changes.
- Preserve progress using the application’s existing user-specific persistence mechanism.
- Ensure replaying a completed challenge cannot award duplicate progress.

## Acceptance Criteria

- All five games are accessible from **Uniform Circular Motion → Fun Zone**.
- Each game includes instructions, interactive controls, accurate animation, feedback, retries, progress tracking, and a winning animation.
- Generated challenges are physically valid and solvable.
- Displayed measurements agree with the underlying calculations.
- All five games contribute correctly to existing progress and score calculations.
- Existing walkthrough, quiz, and other application functionality continue to work.
