# Replace the Motion Diagram Fun Zone Activities

Remove all existing activities from the **Fun Zone** within the **Motion Diagram** tab. Replace them with the following three games.

## Shared Requirements

- Animate an object moving horizontally across the screen. Begin each motion traveling from left to right, but allow direction changes when required by the question.
- Use a shared collection of **at least 10 different moving objects**, such as a car, bicycle, rocket, skateboard, train, airplane, boat, robot, ball, and spaceship. Vary the objects throughout all three games.
- Present varied motion patterns, including:
  - Constant velocity.
  - Speeding up.
  - Slowing down.
  - Stopping.
  - Reversing direction.
  - Motion involving multiple stages.
- Change the motion pattern between consecutive questions.
- Provide four answer choices with exactly one correct answer. Randomize their positions and keep correct answers approximately balanced across all four positions.
- Allow users to replay the motion before answering.
- After each answer, provide a brief explanation connecting the observed motion to the correct diagram or graph.
- Award progress only once per question, then advance to a new question.
- Include clear instructions, a visible progress indicator, and a restart control.
- Keep the layout, controls, and visual style consistent with the rest of the application.

## Game 1: Oil Strike! — Match the Motion

### Gameplay

Show an object moving across the screen. Ask the user to select the **equal-time motion diagram** that matches the animation.

Each diagram must:

- Represent the object’s position at equal time intervals.
- Use clearly spaced dots and direction arrows.
- Accurately show changes in speed and direction.
- Make the chronological order clear, especially when the object reverses direction.

### Progress and Winning Animation

Construct an old-style oil derrick with a clearly visible **hollow vertical pipe running from the ground to the top**.

- Begin with the pipe empty.
- Each correct answer fills the pipe by **one-fifth of its total capacity**.
- Each incorrect answer lowers the fill level by **one-fifth of its total capacity**.
- Keep the fill level between empty and full.
- When the pipe reaches full capacity, declare victory and play an **oil-gushing animation**.

## Game 2: Rocket Rescue — Match the Synchronized Graphs

### Gameplay

Show an object moving across the screen. Ask the user to select the pair of synchronized graphs that matches the animation:

- **Position versus time, x(t), on top.**
- **Velocity versus time, v(t), directly below.**

Each answer choice must contain both graphs. Align their time axes and use the same time interval so users can compare the motion at corresponding times.

Clearly label axes, units, and zero values. Define rightward motion as positive. Ensure that the slope of the position graph agrees with the velocity graph throughout the motion.

### Progress and Winning Animation

Display a rocket with a visible fuel tank.

- Begin with the tank empty.
- Each correct answer adds **20 percentage points** of fuel.
- Each incorrect answer removes **20 percentage points**, with a minimum of zero.
- When the tank reaches 100%, declare victory and play a **rocket-launch animation**.

## Game 3: Acceleration Celebration — Power the Carnival

### Gameplay

Show an object moving across the screen. Ask the user to select the **acceleration-versus-time graph, a(t),** that matches the animation.

- Include positive, zero, and negative acceleration.
- Clearly display the zero-acceleration line and label axes and units.
- Define rightward as the positive direction.
- Include examples demonstrating that negative acceleration can mean slowing down or speeding up, depending on the direction of velocity.
- Use motion patterns with clearly interpretable acceleration. Avoid instantaneous velocity changes that would require undefined or infinite acceleration.

### Progress and Winning Animation

Display a carnival power meter connected to a Ferris wheel.

- Begin with the meter empty.
- Each correct answer adds **20 percentage points** of power.
- Each incorrect answer removes **20 percentage points**, with a minimum of zero.
- When the meter reaches 100%, declare victory and animate the **Ferris wheel spinning with colorful lights and fireworks**.

## Acceptance Criteria

- All previous Motion Diagram Fun Zone activities have been removed.
- All three games are playable and include instructions, feedback, replay, restart, and a winning animation.
- Each game uses the collection of at least 10 moving objects.
- Diagrams and graphs accurately match their associated animations.
- Each progress indicator requires five net correct answers to fill, never drops below zero, and never exceeds 100%.
- Progress reflects answer accuracy, regardless of the direction of motion or the sign of acceleration.
- All diagrams, graphs, answer choices, and progress animations remain readable on supported screen sizes.
