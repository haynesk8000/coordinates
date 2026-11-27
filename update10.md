# Implement Relative Motion Fun Zone Games

Implement the following five game activities in the **Fun Zone of the Relative Motion tab**. Follow the application’s existing visual style and navigation patterns.

## Shared Requirements

- Provide a short introduction explaining each game’s goal, controls, and physics concepts.
- Include **Start**, **Replay**, **Next Challenge**, and **Restart** controls where appropriate.
- Use physically consistent motion, clearly labeled reference frames, and consistent sign conventions.
- Display velocities with units and identify the reference frame for each value.
- Render vector equations using readable vector arrows and subscripts.
- Ensure moving objects face their direction of travel.
- Provide feedback explaining why an attempt succeeded or failed.
- Allow retries without awarding progress more than once for the same challenge.
- Use five distinct successful challenges as the winning condition for each game.
- Increase difficulty gradually as the player progresses.
- Generate solvable challenges and evaluate success using the underlying motion calculations.
- For multiple-choice questions, provide four choices with exactly one correct answer. Shuffle choices and balance correct-answer positions across rounds.
- Keep controls, labels, equations, and animations readable across supported screen sizes.

## 1. River Rescue

### Goal

Steer a boat across a flowing river to rescue five stranded campers.

### Scene and Controls

- Display an overhead river with a boat on one bank and a rescue zone on the opposite bank.
- Show the river current’s speed and direction.
- Let the player adjust the boat’s heading and speed relative to the water.
- Display separate arrows for:
  - Boat velocity relative to the water.
  - Water velocity relative to the shore.
  - Boat velocity relative to the shore, revealed after the attempt or through a hint.

### Gameplay

1. Present a rescue location and current conditions.
2. Let the player set the boat’s heading and speed.
3. Ask the player to predict whether the boat will reach the opposite bank upstream of, downstream of, or inside the rescue zone.
4. When the player selects **Launch**, animate the crossing and leave a visible path.
5. Evaluate whether the boat reaches the rescue zone.
6. Explain how the boat’s velocity and the current combine.
7. Allow adjustments and retries after unsuccessful attempts.

Use the relationship:

\[
\vec{v}_{B/S}=\vec{v}_{B/W}+\vec{v}_{W/S}
\]

Define \(B\) as boat, \(W\) as water, and \(S\) as shore.

### Progress and Difficulty

- Award one rescue for each completed challenge.
- Begin with gentle currents and wide rescue zones.
- Progress to stronger currents, narrower zones, and upstream compensation.
- After five rescues, animate the campers celebrating at the rescue station.

## 2. Sky Delivery

### Goal

Guide a cargo plane through five delivery checkpoints while accounting for wind.

### Scene and Controls

- Display an overhead map containing a starting airport and a target checkpoint.
- Show wind speed and direction.
- Let the player adjust the plane’s heading.
- Introduce adjustable airspeed in later challenges.
- Clearly distinguish the plane’s heading from its ground-track direction.

### Gameplay

1. Present the plane’s airspeed, wind velocity, and target.
2. Let the player choose a heading.
3. Ask the player to predict the direction of travel relative to the ground.
4. When the player selects **Take Off**, animate the flight and draw its ground path.
5. Evaluate whether the plane passes through the checkpoint.
6. If it misses, mark where it crosses the checkpoint line.
7. Explain the result using a vector diagram and allow another attempt.

Use the relationship:

\[
\vec{v}_{P/G}=\vec{v}_{P/A}+\vec{v}_{A/G}
\]

Define \(P\) as plane, \(A\) as air, and \(G\) as ground.

### Progress and Difficulty

- Each successful delivery adds supplies to a visible depot.
- Begin with headwinds and tailwinds.
- Introduce crosswinds, diagonal winds, and smaller checkpoints.
- After five deliveries, show a town celebration and plane flyover.

## 3. Catch That Train!

### Goal

Coordinate package transfers between two trains traveling on parallel tracks.

### Scene and Controls

- Display two trains with marked transfer points.
- Show their initial separation and velocities relative to the ground.
- Let the player choose one train’s velocity before starting.
- Include a **Ride Along** control that switches to a reference frame following either train.

### Gameplay

1. Present the trains’ positions, velocities, and a marked delivery zone.
2. Ask the player whether the transfer points will approach, separate, or maintain their separation.
3. Let the player adjust the designated train’s velocity so the transfer points meet inside the delivery zone.
4. When the player selects **Run**, animate both trains.
5. Let the player select **Transfer** when the marked points align.
6. Use a generous transfer window so success depends primarily on the motion setup.
7. Explain the relative velocity and how it affects the time to alignment.

Use the relationship:

\[
\vec{v}_{A/B}=\vec{v}_{A/G}-\vec{v}_{B/G}
\]

Define \(A\) and \(B\) as the trains and \(G\) as ground.

### Progress and Difficulty

- Award one delivered package per successful challenge.
- Begin with trains moving in the same direction.
- Introduce opposite-direction motion and signed velocities.
- Include prediction questions about equal velocities, explaining why a nonzero gap remains unchanged.
- Keep transfer challenges achievable with the available controls.
- After five deliveries, animate a station celebration.

## 4. Space Docking Academy

### Goal

Dock a spacecraft with a moving space station by matching position and velocity.

### Scene and Controls

- Display a spacecraft and a moving station.
- Show their separation and velocities relative to a shared reference frame.
- Provide controls for changing the spacecraft’s velocity.
- Display a relative-velocity arrow and a docking-speed indicator.
- Allow switching between an external view and a station-centered view.

### Gameplay

1. Present the spacecraft and station with an initial separation.
2. In the **Approach** stage, let the player choose a velocity that closes the gap.
3. In the **Dock** stage, let the player adjust the spacecraft’s velocity to match the station.
4. Evaluate docking using both:
   - Position within the docking tolerance.
   - Relative speed below the safe docking threshold.
5. If the spacecraft overshoots or approaches too quickly, pause and explain the cause.
6. Allow a retry from the challenge’s initial conditions.

Treat velocity adjustments as brief thruster maneuvers. Between maneuvers, maintain constant velocity.

### Progress and Difficulty

- Each successful docking adds a module to an orbital research station.
- Begin with one-dimensional motion and generous tolerances.
- Progress to two-dimensional motion and tighter tolerances.
- After five dockings, display the completed station with a celebration animation.

### Core Teaching Point

Reaching the station’s position is insufficient for safe docking; the spacecraft must also closely match its velocity.

## 5. Whose Motion Is It?

### Goal

Determine an object’s velocity from different observers’ reference frames.

### Scene and Controls

- Display a bus traveling along a road, a passenger walking inside it, and a roadside observer.
- Clearly mark the positive direction.
- Show the bus’s velocity relative to the road and the passenger’s velocity relative to the bus.
- Provide controls to view the scene from the road, bus, or passenger reference frame.

### Gameplay

1. Highlight an observer and identify the reference frame.
2. Ask for the passenger’s, bus’s, or roadside observer’s velocity relative to that frame.
3. Present four choices containing signed numerical values, units, and direction labels.
4. After an answer, animate the scene from the specified observer’s perspective.
5. Keep that observer stationary on screen while other objects move with their correct relative velocities.
6. Explain the answer using a vector equation and a brief description.
7. Advance to a new scenario after the explanation.

Include scenarios where the passenger:

- Walks toward the front of the bus.
- Walks toward the rear.
- Stands still relative to the bus.
- Moves at a velocity that makes them stationary relative to the road.

### Progress and Difficulty

- Each correct answer lights one of five sections of a carnival Ferris wheel.
- Begin with velocities in the same direction.
- Introduce opposite directions, negative velocities, and comparisons between moving observers.
- After five correct answers on distinct challenges, animate the Ferris wheel with lights and fireworks.

## Acceptance Criteria

- All five games are accessible from **Relative Motion → Fun Zone**.
- Each game includes instructions, interactive gameplay, explanatory feedback, retries, progress tracking, and a winning animation.
- Motion calculations and reference-frame transformations are physically correct.
- Switching reference frames preserves the physical scenario and changes the displayed positions and velocities consistently.
- Vector arrows, subscripts, units, and direction labels render clearly.
- Every generated challenge is solvable, and progress is awarded only once per completed challenge.
- Existing functionality elsewhere in the application continues to work.
