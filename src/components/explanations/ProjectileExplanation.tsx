import { formatPhysicsNumber as n, projectileAtTime, projectileFlightTime, type ProjectileInputs } from '../../physics/learningModules';
import { Equation, ExplanationArticle } from './ExplanationArticle';

export function ProjectileExplanation({ inputs, time }: { inputs: ProjectileInputs; time: number }) {
  const state = projectileAtTime(inputs, time);
  const flightTime = projectileFlightTime(inputs);
  const radians = inputs.angleDegrees * Math.PI / 180;
  return <ExplanationArticle id="projectile-motion" heading="Build the motion from components" summary="A projectile is an object moving after launch under gravity. Follow its horizontal and vertical motion together, using one shared clock." sections={[
    { id: 'foundations', title: 'What moves, what stays constant?', body: <>
      <p><strong>Position</strong> tells us where the object is. <strong>Velocity</strong> tells us how quickly position changes and in which direction. <strong>Acceleration</strong> describes how velocity changes. Speed is the magnitude of velocity, so it has no direction and cannot be negative.</p>
      <p>Use right as positive horizontal x and up as positive vertical y. The launch starts at horizontal position zero and height h above the ground. The launch angle is measured above the positive horizontal axis.</p>
      <p>This simulation assumes constant downward gravity, a flat stationary ground, and negligible air resistance. The object is treated as a point; spin, lift, wind, and Earth’s curvature are omitted. Those effects can change a real trajectory.</p>
      <figure className="explanation-diagram">
        <svg viewBox="0 0 360 225" role="img" aria-label="Projectile follows a curved path; horizontal velocity stays rightward, vertical velocity is zero at the apex, and gravity points downward">
          <line x1="30" y1="185" x2="330" y2="185" stroke="#627a8a" strokeWidth="2" />
          <path d="M35 180Q175 -100 320 180" fill="none" stroke="#267e9a" strokeWidth="3" />
          <circle cx="177" cy="40" r="6" fill="#267e9a" />
          <path d="M177 40H240M230 34L240 40L230 46" fill="none" stroke="#7546a2" strokeWidth="3" />
          <path d="M177 52V112M171 102L177 112L183 102" fill="none" stroke="#b25032" strokeWidth="3" />
          <text x="190" y="25">Horizontal velocity</text><text x="190" y="105">Gravity</text>
          <text x="32" y="210">Launch</text><text x="240" y="210">Ground: y = 0</text>
          <text x="120" y="25">Apex</text>
        </svg>
        <figcaption>The path uses two spatial axes. A graph of height versus time is a different representation.</figcaption>
      </figure>
    </> },
    { id: 'symbols', title: 'Symbols, directions, and units', body: <dl className="explanation-symbols">
      <dt>t; T; tₐ</dt><dd>Elapsed time, total time of flight to the ground, and time to the apex, all in seconds (s).</dd>
      <dt>x, y; h; H; R</dt><dd>Horizontal position, vertical position, launch height, maximum height above ground, and horizontal range, all in meters (m).</dd>
      <dt>v₀; θ</dt><dd>Launch speed in meters per second (m/s), and launch angle above horizontal in degrees (°). Use your calculator’s degree mode for a degree angle.</dd>
      <dt>v₀ₓ, v₀ᵧ; vₓ, vᵧ</dt><dd>Initial horizontal and vertical velocity components, and their values at time t, in m/s. Components can be negative.</dd>
      <dt>aₓ, aᵧ; g</dt><dd>Acceleration components and the positive gravitational acceleration magnitude, in meters per second squared (m/s²). Thus aᵧ = −g. Near Earth’s surface, g is about 9.8 m/s²; Explore lets you choose another value.</dd>
    </dl> },
    { id: 'equations', title: 'Build and use the component equations', body: <>
      <h4>1. Split the initial velocity</h4>
      <Equation expression={String.raw`v_{0x}=v_0\cos\theta,\qquad v_{0y}=v_0\sin\theta`} label="Initial horizontal velocity equals launch speed times cosine of launch angle; initial vertical velocity equals launch speed times sine of launch angle" />
      <p>Use these equations first when speed and launch angle are given. The components are perpendicular parts of the same launch velocity, not two separate launches.</p>
      <h4>2. Find position and velocity at a chosen time</h4>
      <Equation expression={String.raw`x(t)=v_{0x}t,\qquad y(t)=h+v_{0y}t-\frac12gt^2`} label="Horizontal position equals initial horizontal velocity times time; vertical position equals launch height plus initial vertical velocity times time minus one half gravity times time squared" />
      <Equation expression={String.raw`v_x(t)=v_{0x},\qquad v_y(t)=v_{0y}-gt`} label="Horizontal velocity stays constant; vertical velocity equals its initial value minus gravity times time" />
      <Equation expression={String.raw`a_x=0,\qquad a_y=-g`} label="Horizontal acceleration is zero and vertical acceleration is negative gravity" />
      <p>Use position equations to locate the projectile and velocity equations to describe its motion. These equations describe the free flight only, from launch until impact. Put the <strong>same time</strong> into the horizontal and vertical equations: gravity changes the vertical component while the horizontal component stays constant. Independence does not mean that the components have separate clocks.</p>
      <h4>3. Determine when it lands</h4>
      <Equation expression={String.raw`T=\frac{v_{0y}+\sqrt{v_{0y}^{\,2}+2gh}}{g},\qquad R=v_{0x}T`} label="Time of flight is initial vertical velocity plus the square root of initial vertical velocity squared plus twice gravity times launch height, all divided by gravity; range is initial horizontal velocity times flight time" />
      <p>Set y to zero and solve the vertical position equation. This is the nonnegative landing-time root for the simulation’s ground at y = 0, with h at least zero and g positive. Then use that time in the horizontal equation to obtain the range. A horizontal launch from ground level has zero free-flight time in this idealized ground model.</p>
      <h4>4. Locate the highest point</h4>
      <Equation expression={String.raw`t_a=\frac{v_{0y}}{g},\qquad H=h+\frac{v_{0y}^{\,2}}{2g}`} label="Time to apex equals initial vertical velocity divided by gravity; maximum height equals launch height plus initial vertical velocity squared divided by twice gravity" />
      <p>For an upward launch, set vertical velocity to zero to find the apex time, then calculate its height. If the initial vertical velocity is zero, the highest point is the launch itself. At the apex, vertical velocity is zero, but horizontal velocity remains. The object’s total velocity is zero there only for a perfectly vertical launch. Acceleration still points downward.</p>
      <h4>Shortcuts have conditions</h4>
      <Equation expression={String.raw`T=\frac{2v_0\sin\theta}{g},\qquad R=\frac{v_0^2\sin(2\theta)}{g}`} label="For equal launch and landing heights, flight time is twice launch speed times sine of angle over gravity, and range is launch speed squared times sine of twice the angle over gravity" />
      <p>Use these shortcuts only when the projectile returns to its <strong>launch height</strong>, gravity is constant, and drag is negligible. In this simulation that means a ground-level launch with h = 0. Landing below an elevated launch requires the general landing-time equation. The familiar maximum-range angle of 45° also assumes equal launch and landing heights and a fixed launch speed.</p>
    </> },
    { id: 'worked-example', title: 'Worked example: a launch and its landing', body: <>
      <p>This example uses launch speed 20 m/s, angle 30°, initial height 0 m, and <strong>g = 10 m/s²</strong> to keep the arithmetic simple. These are fixed example values, independent of your current Explore controls.</p>
      <ol className="explanation-steps">
        <li><strong>Resolve the velocity.</strong> The horizontal component is 20 cos 30° = 10√3 ≈ 17.32 m/s. The vertical component is 20 sin 30° = 10 m/s.</li>
        <li><strong>Find the apex.</strong> Vertical velocity reaches zero at 10 ÷ 10 = 1 s. Height is 0 + 10 × 1 − ½ × 10 × 1² = 5 m. Horizontal velocity is still 17.32 m/s, and acceleration is still 10 m/s² downward.</li>
        <li><strong>Find the landing time.</strong> Set height to zero: 0 = 10t − 5t². The roots are 0 s, the launch event, and 2 s, the later return to ground.</li>
        <li><strong>Find the range.</strong> Horizontal distance is 17.32 × 2 ≈ 34.64 m. The shortcut gives the same result because the launch and landing heights match.</li>
        <li><strong>Check the landing velocity.</strong> The vertical component is 10 − 10 × 2 = −10 m/s, so motion is downward. Together with the unchanged horizontal component, this gives speed 20 m/s on return to the launch height.</li>
      </ol>
    </> },
    { id: 'simulation', title: 'Connect the equations to Explore and the Cannon Game', body: <>
      <p>In Explore, change one control at a time. Increase height and compare the extra flight time and range. At fixed speed, change angle and watch the tradeoff between horizontal and vertical components. Move the time control through the apex and compare the velocity and gravity arrows. Use the walkthrough and Quiz to check your reasoning, then use the same component method to aim in the Cannon Game.</p>
      <p><strong>Your selected launch:</strong> speed {n(inputs.speed)} m/s, angle {n(inputs.angleDegrees)}°, height {n(inputs.initialHeight)} m, and g = {n(inputs.gravity)} m/s². Its initial components are ({n(inputs.speed * Math.cos(radians))}, {n(inputs.speed * Math.sin(radians))}) m/s.</p>
      <p>At the selected time {n(time)} s, position is ({n(state.position.x)}, {n(state.position.y)}) m and velocity components are ({n(state.velocity.x)}, {n(state.velocity.y)}) m/s. The predicted ground landing is at {n(flightTime)} s, with range {n(inputs.speed * Math.cos(radians) * flightTime)} m.</p>
    </> },
    { id: 'misconceptions', title: 'Common Misconceptions', body: <ul>
      <li>Gravity does not wait until the object starts falling. It accelerates the projectile downward throughout the flight.</li>
      <li>Zero vertical velocity at the highest point does not mean zero acceleration, and generally does not mean zero total velocity.</li>
      <li>A negative vertical component means downward motion in the chosen coordinates; speed itself remains nonnegative.</li>
      <li>Horizontal motion does not use up time needed for vertical motion. Under the same initial vertical conditions, a horizontally launched object and a dropped object hit level ground together in this model.</li>
      <li>The equal-height range formula cannot be used unchanged for a projectile launched from a raised platform.</li>
    </ul> },
  ]} />;
}
